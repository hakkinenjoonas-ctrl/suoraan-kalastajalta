import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import CompanyIntroduction, { CompanyIntroductionField } from './CompanyIntroduction.jsx';
import { SellerDetails } from './ConsumerMarketplaceView.jsx';
import { normalizeConsumerListing } from '../lib/consumerMarketplace.js';
describe('optional public company introduction',()=>{
  it('hides missing and whitespace-only introductions',()=>{
    for (const text of [null,undefined,'',' \n ']) expect(renderToStaticMarkup(<CompanyIntroduction text={text}/>)).toBe('');
  });
  it('is collapsed initially, preserves line breaks and treats input as plain text',()=>{
    const html=renderToStaticMarkup(<CompanyIntroduction text={'Kalastamme Saimaalla.\n<script>alert(1)</script>'}/>);
    expect(html).toContain('Katso yritysesittely');expect(html).not.toContain('<details open');
    expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');
    expect(html).toContain('white-space:pre-wrap');
  });
  it('normalizes both API and already normalized listing data',()=>{
    expect(normalizeConsumerListing({id:'1',seller_introduction:' Saimaalta '} ).sellerIntroduction).toBe('Saimaalta');
    expect(normalizeConsumerListing({id:'1',sellerIntroduction:'Saimaalta'}).sellerIntroduction).toBe('Saimaalta');
  });
  it('shows the introduction with seller details for any product type',()=>{
    for(const productCategory of ['catch','food','other']){
      const html=renderToStaticMarkup(<SellerDetails listing={{sellerName:'Kala Oy',sellerIntroduction:'Perheyritys vuodesta 1990.',productCategory}}/>);
      expect(html).toContain('Katso yritysesittely');expect(html).toContain('Perheyritys vuodesta 1990.');
    }
  });
  it('explains publication and limits the optional editable field',()=>{
    const html=renderToStaticMarkup(<CompanyIntroductionField value="" onChange={()=>{}}/>);
    expect(html).toContain('maxLength="2000"');expect(html).toContain('Teksti näkyy julkisesti');expect(html).not.toContain('required');
  });
  it('localizes the interface without translating the authored introduction',()=>{
    for(const [locale,label] of [['sv','Visa företagspresentation'],['en','View company introduction']]){
      const html=renderToStaticMarkup(<CompanyIntroduction text="Kalastamme Saimaalla" locale={locale}/>);
      expect(html).toContain(label);expect(html).toContain('Kalastamme Saimaalla');
    }
  });
});
