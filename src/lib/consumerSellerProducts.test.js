import { describe, expect, it } from 'vitest';
import { sameSellerProducts, nextConsumerProductDraft, calculateSellerReservationBasket } from './consumerSellerProducts.js';
describe('products from the same seller', () => {
  it('groups by business identifier without mixing sellers with the same name', () => {
    const rows = [{id:'a',sellerName:'Kala',sellerBusinessId:'1234567-8'}, {id:'b',sellerName:'New name',sellerBusinessId:' 1234567-8 '}, {id:'c',sellerName:'Kala',sellerBusinessId:'9876543-2'}, {id:'d',sellerName:'Kala'}, {id:'e',sellerName:'Kala'}].map(item => ({status:'published',availableUnits:1,...item}));
    expect(sameSellerProducts(rows, rows[0]).map(x=>x.id)).toEqual(['a','b']);
    expect(sameSellerProducts(rows, rows[3]).map(x=>x.id)).toEqual(['d']);
    expect(sameSellerProducts([...rows, {...rows[0],id:'ended',orderDeadline:'2000-01-01'}, {...rows[0],id:'empty',availableUnits:0}],rows[0]).map(x=>x.id)).toEqual(['a','b']);
  });
  it('carries only pickup details and payment methods into the next new product', () => {
    const initial={productName:'',price:'',quantity:'',nutritionValues:{},detailsReviewed:false};
    const current={productName:'Mäti',price:'15',quantity:'10',detailsReviewed:true,pickupMunicipality:'Helsinki',pickupLocation:'Satama',pickupStart:'start',pickupEnd:'end',orderDeadline:'deadline',paymentMethods:['Käteinen']};
    const next=nextConsumerProductDraft(initial,current);
    expect(next).toMatchObject({...initial,pickupMunicipality:'Helsinki',pickupLocation:'Satama',pickupStart:'start',pickupEnd:'end',orderDeadline:'deadline',paymentMethods:['Käteinen']});
    next.paymentMethods.push('Korttimaksu');
    expect(current.paymentMethods).toEqual(['Käteinen']);
  });
});

describe('shared seller reservation totals', () => {
  it('combines quantities while preserving the product and its own VAT', () => {
    const products = [
      { id: 'roe', vatRate: 0.135, variants: [{ id: 'r', unitType: 'package', packageSizeKg: 0.1, unitPrice: 10, availableUnits: 5 }] },
      { id: 'fish', vatRate: 0.255, variants: [{ id: 'f', unitType: 'package', packageSizeKg: 1, unitPrice: 20, availableUnits: 5 }] },
    ];
    const result = calculateSellerReservationBasket(products, { r: 2, f: 1 });
    expect(result.grossTotal).toBe(40);
    expect(result.lines.map((line) => line.listing.id)).toEqual(['roe', 'fish']);
    expect(result.lines[0].netTotal).not.toBe(result.lines[1].netTotal);
    expect(calculateSellerReservationBasket(products, { f: 1 }).lines.map((line) => line.listing.id)).toEqual(['fish']);
    expect(calculateSellerReservationBasket(products, {}).lines).toEqual([]);
  });
});
