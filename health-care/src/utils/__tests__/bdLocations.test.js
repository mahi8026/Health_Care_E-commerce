import { DIVISION_DISTRICTS, DIVISIONS, getDivisionForDistrict } from '../bdLocations';

describe('bdLocations', () => {
  it('exposes all eight divisions', () => {
    expect(DIVISIONS).toHaveLength(8);
    expect(DIVISIONS).toContain('Chattogram');
    expect(DIVISIONS).toContain('Mymensingh');
  });

  it('resolves districts and divisions case-insensitively', () => {
    expect(getDivisionForDistrict('Chattogram')).toBe('Chattogram');
    expect(getDivisionForDistrict('chattogram')).toBe('Chattogram');
    expect(getDivisionForDistrict('Cox\'s Bazar')).toBe('Chattogram');
    expect(getDivisionForDistrict('Sylhet')).toBe('Sylhet');
    expect(getDivisionForDistrict(' dhaka ')).toBe('Dhaka');
    expect(getDivisionForDistrict('Rajshahi')).toBe('Rajshahi');
  });

  it('falls back safely for empty or unknown values', () => {
    expect(getDivisionForDistrict('')).toBe('Dhaka');
    expect(getDivisionForDistrict(undefined)).toBe('Dhaka');
    expect(getDivisionForDistrict('Atlantis')).toBe('Dhaka');
    expect(getDivisionForDistrict('Atlantis', 'Chattogram')).toBe('Chattogram');
  });

  it('contains every district under exactly one division', () => {
    const all = Object.values(DIVISION_DISTRICTS).flat();
    expect(new Set(all).size).toBe(all.length);
  });
});
