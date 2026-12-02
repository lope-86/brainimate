import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {makeDoc} from '$lib/editor/editor';
import {makeImageItem} from '$lib/core/items';
import {defaultInterpolationOptions,interpolationPreferenceKey,readInterpolationPreferences,writeInterpolationPreferences} from './interpolation-preferences';
function fixture(){const doc=makeDoc(128,128,24),layer=doc.layers[0];layer.keyframes=[0,2,4,6,8].map(frame=>({frame,items:[makeImageItem('art','Artwork',128,128)],pose:{},tween:null,label:''}));layer.length=10;return{doc,layer};}
beforeEach(()=>{const data=new Map();vi.stubGlobal('sessionStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});});afterEach(()=>vi.unstubAllGlobals());
describe('source-scoped interpolation session settings',()=>{
 it('retains explicit controls across dialog/project reopening without serializing artwork',()=>{
  const{doc,layer}=fixture(),o={...defaultInterpolationOptions(layer),mode:'flow' as const,count:8,pairs:4,sceneBatch:true,background:'border' as const,poseModel:'wide' as const,overlap:'sharp' as const,detailLock:.4 as const,flowQuality:'balanced' as const};
  writeInterpolationPreferences(interpolationPreferenceKey(doc,layer),o);const reopened=JSON.parse(JSON.stringify(doc));expect(readInterpolationPreferences(reopened,reopened.layers[0])).toEqual(o);
  expect(sessionStorage.getItem('brainimate-interpolation-session-v1')).not.toContain('Artwork');
 });
 it('keeps Strict and no normalization for different artwork or geometry',()=>{
  const{doc,layer}=fixture(),o={...defaultInterpolationOptions(layer),flowQuality:'balanced' as const,background:'border' as const};writeInterpolationPreferences(interpolationPreferenceKey(doc,layer),o);
  doc.width=256;expect(readInterpolationPreferences(doc,layer)).toMatchObject({flowQuality:'strict',background:'none'});
  doc.width=128;layer.keyframes[0].items[0].transform[4]=10;expect(readInterpolationPreferences(doc,layer).background).toBe('none');
 });
 it('uses Extend by default only when a new source has insufficient gaps',()=>{
  const{layer}=fixture();expect(defaultInterpolationOptions(layer).timing).toBe('keep');layer.keyframes[1].frame=1;expect(defaultInterpolationOptions(layer).timing).toBe('extend');
 });
 it('handles corrupt/unavailable storage and bounds settings to valid source counts',()=>{
  const{doc,layer}=fixture();sessionStorage.setItem('brainimate-interpolation-session-v1','broken');expect(readInterpolationPreferences(doc,layer).flowQuality).toBe('strict');
  writeInterpolationPreferences(interpolationPreferenceKey(doc,layer),{...defaultInterpolationOptions(layer),pairs:100,count:100,start:100,sceneBatch:true});expect(readInterpolationPreferences(doc,layer)).toMatchObject({start:3,pairs:1,count:8,sceneBatch:false});
  vi.stubGlobal('sessionStorage',{getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');}});expect(()=>writeInterpolationPreferences(interpolationPreferenceKey(doc,layer),defaultInterpolationOptions(layer))).not.toThrow();expect(readInterpolationPreferences(doc,layer).flowQuality).toBe('strict');
 });
});
