import test from 'node:test';
import assert from 'node:assert/strict';
import { offlinePaymentPayload, paymentEvidenceError, paymentSlipExtension } from './paymentEvidence.js';
test('keeps JSON fields unchanged when no slip is supplied',()=>{
  const fields={external_reference:'QA-BANK-123',request_key:'uuid',payment_method:'Bank Transfer'};
  assert.equal(offlinePaymentPayload(fields,null),fields);
});
test('multipart preserves the real reference, request key and slip bytes',async()=>{
  const proof=new File(['%PDF-1.4 synthetic'],'qa.pdf',{type:'application/pdf'});
  const payload=offlinePaymentPayload({external_reference:'QA-BKASH-123',request_key:'uuid',custom_payment_amount:200,ignored:null},proof);
  assert.equal(payload.get('external_reference'),'QA-BKASH-123');
  assert.equal(payload.get('request_key'),'uuid');assert.equal(payload.get('custom_payment_amount'),'200');
  assert.equal(payload.has('ignored'),false);assert.equal(await payload.get('proof').text(),'%PDF-1.4 synthetic');
});
test('field validation errors take priority over generic payment errors',()=>{
  assert.equal(paymentEvidenceError({response:{data:{message:'Invalid request',errors:{external_reference:['Already recorded']}}}}),'Already recorded');
});
test('download filenames preserve PDF, PNG, JPEG and WebP formats',()=>{
  assert.equal(paymentSlipExtension('application/pdf'),'pdf');
  assert.equal(paymentSlipExtension('image/png'),'png');
  assert.equal(paymentSlipExtension('image/jpeg'),'jpg');
  assert.equal(paymentSlipExtension('image/webp'),'webp');
  assert.equal(paymentSlipExtension('application/pdf;charset=utf-8'),'pdf');
  assert.equal(paymentSlipExtension('unknown'),'bin');
});
