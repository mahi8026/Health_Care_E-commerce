const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Product = require('../models/Product');
const logger = require('../utils/logger');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { sendNewRfqAdminEmail } = require('../utils/emailService');
const n8nWebhookService = require('../services/n8nWebhookService');

const PHONE_PATTERN = /^[0-9+\-().\s]{6,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_ITEMS = 100;
const MAX_QTY = 100000;
const MAX_NOTES = 2000;
const VALID_TERMS = [30, 60, 90];

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

function validateContact(body) {
  const errors = [];
  const values = {};

  const organization = cleanText(body.organization);
  if (organization.length < 2) {
    errors.push({ field: 'organization', message: 'Organization must be at least 2 characters' });
  } else if (organization.length > 200) {
    errors.push({ field: 'organization', message: 'Organization must be 200 characters or fewer' });
  } else {
    values.organization = organization;
  }

  const contactName = cleanText(body.contact_name ?? body.name);
  if (contactName.length < 2) {
    errors.push({ field: 'contact_name', message: 'Contact name is required' });
  } else if (contactName.length > 160) {
    errors.push({ field: 'contact_name', message: 'Contact name must be 160 characters or fewer' });
  } else {
    values.contact_name = contactName;
  }

  const organizationType = cleanText(body.organization_type);
  if (!Lead.ORG_TYPES.includes(organizationType)) {
    errors.push({ field: 'organization_type', message: 'Invalid organization type' });
  } else {
    values.organization_type = organizationType;
  }

  const district = cleanText(body.district);
  if (district.length < 2) {
    errors.push({ field: 'district', message: 'District is required' });
  } else if (district.length > 120) {
    errors.push({ field: 'district', message: 'District must be 120 characters or fewer' });
  } else {
    values.district = district;
  }

  const division = cleanText(body.division);
  if (division.length < 2) {
    errors.push({ field: 'division', message: 'Division is required' });
  } else if (division.length > 120) {
    errors.push({ field: 'division', message: 'Division must be 120 characters or fewer' });
  } else {
    values.division = division;
  }

  const phone = cleanText(body.phone);
  if (!PHONE_PATTERN.test(phone)) {
    errors.push({ field: 'phone', message: 'Invalid contact phone number' });
  } else {
    values.phone = phone;
  }

  const email = cleanText(body.email).toLowerCase();
  if (email && (!EMAIL_PATTERN.test(email) || email.length > 200)) {
    errors.push({ field: 'email', message: 'Invalid email address' });
  } else if (email) {
    values.email = email;
  }

  return { errors, values };
}

function validateItemsAndTerms(body) {
  const errors = [];
  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (rawItems.length > MAX_ITEMS) {
    errors.push({ field: 'items', message: `At most ${MAX_ITEMS} products can be included` });
  }

  const items = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') {
      errors.push({ field: 'items', message: 'Invalid product line' });
      continue;
    }
    const productId = cleanText(raw.product);
    const qty = Number(raw.qty);
    if (!/^[0-9a-fA-F]{24}$/.test(productId) || !mongoose.isValidObjectId(productId)) {
      errors.push({ field: 'items', message: 'One or more selected products are invalid' });
      continue;
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      errors.push({
        field: 'items',
        message: `Quantity must be a whole number between 1 and ${MAX_QTY}`,
      });
      continue;
    }
    items.push({ productId, qty });
  }

  const notes = typeof body.notes === 'string' ? Lead.sanitizeNote(body.notes) : '';
  if (!items.length && !notes) {
    errors.push({ field: 'requirements', message: 'Add at least one product or describe your requirement' });
  }

  let paymentTerms;
  if (body.paymentTerms !== undefined && body.paymentTerms !== null && body.paymentTerms !== '') {
    paymentTerms = Number(body.paymentTerms);
    if (!VALID_TERMS.includes(paymentTerms)) {
      errors.push({ field: 'paymentTerms', message: 'Invalid payment terms. Choose 30, 60 or 90 days' });
    }
  }

  return { errors, items, notes, paymentTerms };
}

// POST /api/rfq — public guest RFQ intake.
// Creates a new CRM lead only; never returns lead documents or contact details.
exports.createPublicRfq = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const contact = validateContact(body);
    const details = validateItemsAndTerms(body);
    const errors = [...contact.errors, ...details.errors];
    if (errors.length) {
      return errorResponse(res, 'Validation failed', errors, 400);
    }

    let productsById = new Map();
    if (details.items.length) {
      const ids = [...new Set(details.items.map((item) => item.productId))];
      const products = await Product.find({ _id: { $in: ids }, isActive: true })
        .select('name sku')
        .lean();
      productsById = new Map(products.map((product) => [String(product._id), product]));
      const missing = ids.some((id) => !productsById.has(id));
      if (missing) {
        return errorResponse(
          res,
          'One or more selected products are no longer available',
          [{ field: 'items', message: 'Remove unavailable products and try again' }],
          400
        );
      }
    }

    const now = new Date();
    const rawAttribution = body.attribution && typeof body.attribution === 'object' ? body.attribution : {};
    const attribution = Lead.sanitizeAttribution(rawAttribution);
    const source = Lead.deriveLeadSource(attribution);
    const landingPage = typeof rawAttribution.landing_page === 'string'
      ? rawAttribution.landing_page.trim().slice(0, 300)
      : undefined;

    const notificationItems = details.items.map(({ productId, qty }) => {
      const product = productsById.get(String(productId));
      return { name: product.name, sku: product.sku || '', qty };
    });
    const itemLines = notificationItems.map(
      (item) => `${item.name}${item.sku ? ` (${item.sku})` : ''} × ${item.qty}`
    );
    const noteParts = [];
    if (itemLines.length) {
      noteParts.push(`RFQ items: ${itemLines.join('; ')}`);
    }
    if (details.paymentTerms) {
      noteParts.push(`Preferred payment terms: ${details.paymentTerms} days`);
    }
    if (details.notes) {
      noteParts.push(`Requirement notes: ${details.notes}`);
    }
    const noteText = Lead.sanitizeNote(`Public RFQ submission — ${noteParts.join(' | ')}`).slice(0, MAX_NOTES);

    const lead = await Lead.create({
      organization: contact.values.organization,
      organization_type: contact.values.organization_type,
      district: contact.values.district,
      division: contact.values.division,
      contact_name: contact.values.contact_name,
      phone: contact.values.phone,
      email: contact.values.email,
      source,
      medium: attribution.utm_medium || undefined,
      campaign: attribution.utm_campaign || undefined,
      content: attribution.utm_content || undefined,
      landing_page: landingPage,
      first_touch_at: now,
      last_touch_at: now,
      status: 'new',
      rfq_status: 'requested',
      customer_status: 'prospect',
      customer: null,
      assigned_to: null,
      notes: noteText ? [{ text: noteText, at: now, by: 'public_rfq' }] : [],
      related_quotes: [],
    });

    logger.info(`[publicRfq] created ${lead.lead_id} source=${source}`);

    const notification = {
      reference: lead.lead_id,
      organization: contact.values.organization,
      organizationType: contact.values.organization_type,
      contactName: contact.values.contact_name,
      phone: contact.values.phone,
      email: contact.values.email || '',
      district: contact.values.district,
      division: contact.values.division,
      source,
      paymentTerms: details.paymentTerms || null,
      items: notificationItems,
      notes: details.notes || '',
      landingPage: landingPage || '',
      submittedAt: now,
    };

    // Admin/ops notifications are fire-and-forget: failures must never block
    // or roll back the public RFQ response. Only the lead reference is logged.
    try {
      n8nWebhookService.emitEvent('rfq-created', {
        leadId: String(lead._id || ''),
        reference: notification.reference,
        organization: notification.organization,
        organizationType: notification.organizationType,
        contactName: notification.contactName,
        phone: notification.phone,
        email: notification.email || null,
        district: notification.district,
        division: notification.division,
        source: notification.source,
        medium: attribution.utm_medium || null,
        campaign: attribution.utm_campaign || null,
        content: attribution.utm_content || null,
        landingPage: notification.landingPage || null,
        paymentTerms: notification.paymentTerms,
        itemCount: notification.items.length,
        items: notification.items,
        notes: notification.notes || null,
        status: lead.status,
        rfqStatus: lead.rfq_status,
        submittedAt: now.toISOString(),
      });
    } catch (n8nErr) {
      logger.error(`[publicRfq] n8n notification error for ${lead.lead_id}: ${n8nErr.message}`);
    }

    try {
      Promise.resolve(sendNewRfqAdminEmail(notification)).catch((emailErr) => {
        logger.error(`[publicRfq] admin email error for ${lead.lead_id}: ${emailErr.message}`);
      });
    } catch (emailErr) {
      logger.error(`[publicRfq] admin email error for ${lead.lead_id}: ${emailErr.message}`);
    }

    return successResponse(res, { reference: lead.lead_id }, 'Request received', 201);
  } catch (error) {
    if (error && error.name === 'ValidationError') {
      const errs = Object.keys(error.errors || {}).map((field) => ({
        field,
        message: error.errors[field].message,
      }));
      return errorResponse(res, 'Validation failed', errs, 400);
    }
    logger.error(`[publicRfq] ${error.message}`);
    return errorResponse(res, 'Unable to submit request', null, 500);
  }
};

exports.validateContact = validateContact;
exports.validateItemsAndTerms = validateItemsAndTerms;
