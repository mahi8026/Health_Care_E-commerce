import { DELIVERY_ZONE_INFO, getDeliveryEta, getDeliveryZone } from '../DeliveryOptions';

describe('getDeliveryEta', () => {
  it('returns the same ETA shown by the delivery zone card', () => {
    expect(getDeliveryEta('Dhaka')).toBe(DELIVERY_ZONE_INFO.inside_dhaka.eta);
    expect(getDeliveryEta('Gazipur')).toBe(DELIVERY_ZONE_INFO.dhaka_suburban.eta);
    expect(getDeliveryEta('Chattogram')).toBe(DELIVERY_ZONE_INFO.outside_dhaka.eta);
    expect(getDeliveryEta('')).toBe(DELIVERY_ZONE_INFO.inside_dhaka.eta);
  });

  it('matches getDeliveryZone for all three zones', () => {
    for (const district of ['Dhaka', 'Narayanganj', 'Sylhet']) {
      const zone = getDeliveryZone(district);
      expect(getDeliveryEta(district)).toBe(DELIVERY_ZONE_INFO[zone].eta);
    }
  });
});
