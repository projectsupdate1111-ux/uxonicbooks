import test from 'node:test';import assert from 'node:assert/strict';
import {checkoutStatusSchema,checkoutOrderSchema,paymentProofSchema} from '../src/modules/core/commerce/contracts.ts';
import {friendlyError} from '../src/lib/errors.ts';
test('checkout status uses existing edge response',()=>{assert.deepEqual(checkoutStatusSchema.parse({enabled:false}),{enabled:false});assert.equal(checkoutStatusSchema.safeParse({online_enabled:true}).success,false);});
test('checkout order requires server order id, amount and public key',()=>{const value={key_id:'rzp_test_public',order_id:'order_1',amount:49900,currency:'INR',description:'Suite',org_name:'Studio',prefill:{email:'test@example.com',contact:''}};assert.equal(checkoutOrderSchema.safeParse(value).success,true);assert.equal(checkoutOrderSchema.safeParse({...value,order_id:undefined}).success,false);});
test('verification proof cannot omit payment signature',()=>{assert.equal(paymentProofSchema.safeParse({order_id:'order_1',payment_id:'pay_1'}).success,false);});
test('pending verification does not advise paying twice',()=>{assert.match(friendlyError(new Error('payment_verification_pending')),/verification|verify/i);});
test('location denial provides an actionable explanation',()=>{assert.match(friendlyError(new Error('location_permission_denied')),/location/i);});
