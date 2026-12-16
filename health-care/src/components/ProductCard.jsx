'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import { useAuth } from '@/context/AuthContext';
import { useT } from '@/hooks/useT';
import WishlistButton from './wishlist/WishlistButton';
import RatingStars from '@/components/ui/RatingStars';
import { getProductPriceDisplay } from '@/utils/pricing';
import { getProductCardImage } from '@/utils/cloudinary';
import { generateProductAltText } from '@/utils/bangladeshSEO';

const ProductCard = React.memo(function ProductCard({ product, onProductClick, showStockBadge = false, showFeaturedBadge = false, showCategory = false }) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { toggleCompare, isInCompare } = useCompare();
  const { user } = useAuth();
  const t = useT();
  const [addingToCart, setAddingToCart] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  // F-03 / WS-3D2-A: image DOM existence is data-driven.
  // SSR renders the product image whenever the product data already carries
  // one. The previous IntersectionObserver gate made every server-rendered
  // card emit a skeleton instead of the image, hiding product images from
  // crawlers. Native loading="lazy" below already defers off-screen fetches.
  // Compute primary image from product.images array - handle both old and new formats
  const imageData = product.images?.find(img => typeof img === 'object' && img.isPrimary) || product.images?.[0];
  const rawImageUrl = imageData ? (typeof imageData === 'string' ? imageData : imageData?.url) : null;
  const primaryImage = rawImageUrl ? {
    url: getProductCardImage(rawImageUrl), // Apply Cloudinary transforms — bypasses Next.js proxy
    alt: typeof imageData === 'object' ? (imageData.alt || product.name) : product.name
  } : null;

  // Calculate B2B pricing if user is eligible
  const category = typeof product.category === 'object' ? product.category : null;
  const priceDisplay = getProductPriceDisplay(product, user, category);

  // Calculate savings and discount percentage (from oldPrice or B2B discount)
  const price = priceDisplay.price || 0;
  const oldPrice = product.oldPrice || 0;
  
  // Show B2B savings if applicable, otherwise show regular discount
  const savings = priceDisplay.isB2BPrice 
    ? priceDisplay.savings 
    : (oldPrice > price ? oldPrice - price : 0);
  
  const discountPercent = priceDisplay.isB2BPrice
    ? priceDisplay.discountPct
    : (oldPrice > 0 ? Math.round((savings / oldPrice) * 100) : 0);
  
  const hasDiscount = savings > 0 && discountPercent > 0;

  // Check if product is in compare list
  const inCompareList = isInCompare(product._id || product.id);

  // Handle add to cart
  const handleAddToCart = useCallback(async (e) => {
    e.stopPropagation(); // Prevent card click
    setAddingToCart(true);
    try {
      addToCart(product, 1);
      // Show brief success feedback
      setTimeout(() => setAddingToCart(false), 1000);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error adding to cart:', error);
      setAddingToCart(false);
    }
  }, [addToCart, product]);

  // Handle compare toggle
  const handleCompareToggle = useCallback((e) => {
    e.stopPropagation(); // Prevent card click
    setIsComparing(true);
    try {
      toggleCompare(product);
      setTimeout(() => setIsComparing(false), 500);
    } catch (error) {
      process.env.NODE_ENV !== "production" && console.error('Error toggling compare:', error);
      setIsComparing(false);
    }
  }, [toggleCompare, product]);

  // Handle navigate to quote request (quote-only products)
  const handleRequestQuote = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/quotes/request?source=product&product=${product._id || product.id}&qty=1`);
  }, [product, router]);

  // Handle view details — always navigate to slug for canonical SEO URLs
  const handleViewDetails = useCallback((e) => {
    e.stopPropagation();
    const productSlug = product.slug || product._id || product.id;
    if (onProductClick) {
      onProductClick(productSlug);
    } else {
      router.push(`/products/${productSlug}`);
    }
  }, [product, onProductClick, router]);

  // Crawlable product URL — slug is canonical; ObjectId mirrors the old
  // router.push fallback so behavior is unchanged for slug-less items.
  const productHref = `/products/${product.slug || product._id || product.id}`;

  // Real anchors must own navigation. Delegate to onProductClick when a
  // parent supplied one; otherwise let Next's client-side nav handle it.
  // stopPropagation prevents the wrapper div's onClick from firing a
  // duplicate router.push.
  const handleLinkClick = useCallback((e) => {
    e.stopPropagation();
    if (onProductClick) {
      e.preventDefault();
      onProductClick(product.slug || product._id || product.id);
    }
  }, [onProductClick, product]);

  return (
    <Link prefetch={false}
      href={productHref}
      aria-label={`${product.name} — view details`}
      className="group bg-[var(--color-background-primary)] border-[0.5px] border-[var(--color-border-tertiary)] rounded-md overflow-hidden flex flex-col hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 ease-out cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-1 block"
      onClick={handleLinkClick}
    >
      {/* Image Container - Fixed aspect ratio 1:1 (square) for consistent sizing */}
      <div className="aspect-square w-full bg-[var(--color-background-secondary)] flex items-center justify-center relative flex-shrink-0 overflow-hidden">
        {primaryImage ? (
          <>
            <Image
              src={primaryImage.url}
              alt={generateProductAltText(product, 'main')}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 250px"
              className="object-cover p-3 group-hover:scale-105 transition-transform duration-200 ease-out"
              loading="lazy"
              decoding="async"
              unoptimized
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.image-fallback');
                if (fallback) {
                  fallback.classList.remove('hidden');
                  fallback.classList.add('flex');
                }
              }}
            />
            {/* Fallback shown when image fails to load */}
            <div className="image-fallback hidden absolute inset-0 items-center justify-center text-5xl text-[var(--color-text-tertiary)] bg-[var(--color-background-tertiary)]">
              🏥
            </div>
          </>
        ) : (
          /* Fallback shown when no image exists */
          <div className="flex items-center justify-center w-full h-full text-5xl text-[var(--color-text-tertiary)] bg-[var(--color-background-tertiary)]">
            🏥
          </div>
        )}
        
        {/* Save Badge - Top Left - Compact version */}
        {hasDiscount && (
          <div className="absolute top-1.5 left-1.5 bg-[var(--color-brand-orange)] text-white px-1.5 py-0.5 rounded text-[11px] font-semibold shadow-sm z-[2]">
            -{discountPercent}%
          </div>
        )}
        
        {/* Other Badges - Compact */}
        <div className="absolute top-1.5 left-1.5 flex flex-col gap-0.5 z-[2]" style={{ marginTop: hasDiscount ? '22px' : '0' }}>
          {product.badges?.map((badge, idx) => (
            <span key={idx} className={`text-[11px] px-1 py-0.5 rounded font-medium ${badge.className}`}>
              {badge.text}
            </span>
          ))}
          {showFeaturedBadge && product.isFeatured && !hasDiscount && (
            <span className="bg-warning text-warning-ink text-[11px] font-semibold px-1.5 py-0.5 rounded shadow-sm">
              ⭐
            </span>
          )}
        </div>

        {/* Stock badge - Top Right (optional) - Compact */}
        {showStockBadge && (
          <div className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[11px] font-semibold shadow-sm z-[2] ${
            product.stock > 0
              ? product.stock <= (product.lowStockThreshold || 10)
                ? 'bg-warning text-warning-ink'
                : 'bg-success text-success-ink'
              : 'bg-danger text-white'
          }`} style={{ marginRight: showStockBadge ? '60px' : '0' }}>
            {product.stock <= 0 ? 'Out'
              : product.stock <= (product.lowStockThreshold || 10)
                ? `Only ${product.stock} left`
                : product.stock > 99 ? '99+' : `${product.stock} in stock`}
          </div>
        )}
        
        {/* Wishlist Button - Top Right - Compact */}
        <div className="absolute top-1.5 right-1.5 flex gap-1 z-[3]">
          <WishlistButton productId={product._id || product.id} size="small" />
          {/* Compare Button - Compact */}
          <button
            onClick={handleCompareToggle}
            disabled={isComparing}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all shadow-sm ${
              inCompareList
                ? 'bg-role-admin text-white'
                : 'bg-white/90 text-[var(--color-text-secondary)] hover:bg-white'
            }`}
            title={inCompareList ? 'Remove from compare' : 'Add to compare'}
            aria-label={inCompareList ? 'Remove from compare' : 'Add to compare'}
            aria-pressed={inCompareList}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>
            </svg>
          </button>
        </div>
      </div>
      
      {/* Content - Extra Compact on Mobile */}
      <div className="p-1.5 sm:p-2 flex-1 flex flex-col">
        {/* Category (optional) + Brand */}
        {showCategory && (
          <div className="flex items-center gap-1 mb-0.5 flex-wrap">
            <span className="text-[11px] font-semibold text-brand-teal uppercase tracking-wide">
              {typeof product.category === 'object' ? product.category?.name : product.category}
            </span>
            <span className="text-[var(--color-text-tertiary)] text-[11px]">·</span>
          </div>
        )}
        {/* Brand - Extra Compact */}
        <div className="text-[11px] text-brand-teal font-medium uppercase tracking-wide mb-0.5">
          {typeof product.brand === 'object' ? product.brand?.name : product.brand}
        </div>
        
        {/* Product Name - Compact with 2 lines */}
        <div className="text-[11px] sm:text-xs font-medium leading-tight text-[var(--color-text-primary)] mb-0.5 sm:mb-1 flex-1 line-clamp-2 min-h-[2rem] sm:min-h-[2.25rem]">
          {product.name}
        </div>
        
        {/* Rating - Extra Compact */}
        <div className="mb-1 sm:mb-1.5">
          <RatingStars
            rating={typeof product.rating === 'object' && product.rating !== null ? product.rating?.average || 0 : product.rating || 0}
            count={product.reviews}
            size="sm"
          />
        </div>
        
        {/* Price - Extra Compact with B2B indicator */}
        <div className="flex flex-col gap-1 mb-1.5 sm:mb-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-[family-name:var(--font-lora)] text-sm sm:text-base font-bold text-brand-navy">
              {priceDisplay.formatted}
            </span>
            {priceDisplay.showOriginalPrice && (
              <span className="text-[11px] text-[var(--color-text-secondary)] line-through">
                {priceDisplay.originalPriceFormatted}
              </span>
            )}
            {!priceDisplay.isB2BPrice && product.oldPrice && (
              <span className="text-[11px] text-[var(--color-text-secondary)] line-through">
                ৳{product.oldPrice.toLocaleString()}
              </span>
            )}
          </div>
          {/* B2B Price Badge - Compact */}
          {priceDisplay.isB2BPrice && (
            <span className="inline-flex items-center gap-0.5 text-[11px] text-role-admin font-semibold bg-purple-50 px-1.5 py-0.5 rounded-full w-fit">
              <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L2 7v10c0 5.5 3.8 10.7 10 12 6.2-1.3 10-6.5 10-12V7l-10-5z"/>
              </svg>
              B2B Price
            </span>
          )}
        </div>
        
        {/* Stock Status - Extra Compact */}
        <div className="flex items-center gap-0.5 sm:gap-1 mb-1 sm:mb-1.5">
          <div className="w-1 h-1 sm:w-1 sm:h-1 rounded-full bg-[var(--color-status-success)] flex-shrink-0"></div>
          <span className="text-[11px] sm:text-xs text-[var(--color-text-secondary)]">
            {product.stock <= 0 ? 'Out of stock'
              : product.stock <= (product.lowStockThreshold || 10)
                ? `Only ${product.stock} left`
                : 'In stock'}
          </span>
        </div>
        
        {/* Action Buttons - Extra Compact on mobile */}
        <div className="grid grid-cols-2 gap-1 sm:gap-1.5">
          {price <= 0 ? (
            <button
              type="button"
              onClick={handleRequestQuote}
              className="bg-brand-teal text-white border-none px-2 sm:px-3 py-2 sm:py-2.5 rounded text-[11px] sm:text-xs font-medium cursor-pointer hover:bg-[var(--color-brand-teal-hover)] active:scale-95 transition-all duration-150 flex items-center justify-center gap-1"
            >
              <span className="hidden sm:inline">Request Quote</span>
              <span className="sm:hidden">Quote</span>
            </button>
          ) : (
            <button
              onClick={handleAddToCart}
              disabled={addingToCart}
              className="relative overflow-hidden bg-brand-teal text-white border-none px-2 sm:px-3 py-2 sm:py-2.5 rounded text-[11px] sm:text-xs font-medium cursor-pointer hover:bg-[var(--color-brand-teal-hover)] active:scale-95 transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1"
            >
              {addingToCart ? (
                <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
                    <circle cx="9" cy="21" r="1"/>
                    <circle cx="20" cy="21" r="1"/>
                    <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
                  </svg>
                  <span className="hidden sm:inline">{t('products.addToCart')}</span>
                  <span className="sm:hidden truncate">Add</span>
                </>
              )}
            </button>
          )}
          <button 
            onClick={handleViewDetails}
            className="bg-transparent text-brand-navy border border-brand-navy px-2 sm:px-3 py-2 sm:py-2.5 rounded text-[11px] sm:text-xs font-medium cursor-pointer hover:bg-[var(--color-background-secondary)] active:scale-95 transition-all duration-150"
          >
            <span className="hidden sm:inline">{t('products.viewDetails')}</span>
            <span className="sm:hidden">View</span>
          </button>
        </div>
      </div>
    </Link>
  );
});

export default ProductCard;
