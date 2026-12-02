import { describe, expect, it } from 'vitest';
import { makeDoc } from '$lib/editor/editor';
import { docLength } from '$lib/anim/timeline';
import { packDoc, parseBytes } from '$lib/io/project';
import { directorDepthLayers, sanitizeDirectorTrack } from './camera';
import { createDirectorDemo } from './demo';

describe('Moonlit Director sample and native persistence', () => {
  it('retains a full six-second 24 fps take with two intact native actor rigs', async () => {
    const doc = await createDirectorDemo();
    const actors = doc.layers.filter(layer => layer.type === 'rig');
    expect(docLength(doc)).toBe(144);
    expect(doc.fps).toBe(24);
    expect(actors.map(rig => [rig.bones.length, rig.keyframes.length])).toEqual([[19, 144], [19, 144]]);
    expect(doc.director?.shots.map(shot => [shot.from, shot.to])).toEqual([[0, 35], [36, 101], [102, 143]]);
    expect(doc.director?.shots[1].followRigId).toBe(actors[0].id);
    expect(new Set(Object.values(doc.director?.parallax ?? {})).size).toBeGreaterThan(2);
    expect(doc.director?.impacts).toHaveLength(2);
    const artId = actors[0].character!.artworkLayers[0];
    expect(directorDepthLayers(doc).map(layer => layer.id)).not.toContain(artId);
    const badDepth = { ...doc.director!, parallax: { ...doc.director!.parallax, [artId]: .2 } };
    expect(sanitizeDirectorTrack(badDepth, doc)?.parallax).not.toHaveProperty(artId);
  });

  it('roundtrips editable shots, layer IDs, effects and the original rig keys in a native ZIP', async () => {
    const doc = await createDirectorDemo();
    const reopen = parseBytes(packDoc(doc)).doc;
    expect(reopen.director).toEqual(doc.director);
    // The existing JSON format canonicalizes negative zero in mirrored binds.
    const rigs = (value: typeof doc) => JSON.stringify(value.layers.filter(layer => layer.type === 'rig'));
    expect(rigs(reopen)).toBe(rigs(doc));
  });

  it('opens older documents normally and drops malformed Director metadata', () => {
    const doc = makeDoc(640, 360, 24);
    expect(parseBytes(packDoc(doc)).doc).not.toHaveProperty('director');
    const bad = new TextEncoder().encode(JSON.stringify({ ...doc, director: { shots: 'broken' } }));
    const recovered = parseBytes(bad).doc;
    expect(recovered.layers).toEqual(doc.layers);
    expect(recovered).not.toHaveProperty('director');
  });
});

it('cancels demo generation without mutating a live project or returning a partial storyboard',async()=>{const abort=new AbortController();await expect(createDirectorDemo(abort.signal,(done)=>{if(done>=5)abort.abort();})).rejects.toMatchObject({name:'AbortError'});});

it('roundtrips disabled camera output while retaining editable shot/key data',async()=>{const doc=await createDirectorDemo();doc.director!.enabled=false;const opened=parseBytes(packDoc(doc)).doc;expect(opened.director).toEqual(doc.director);expect(opened.layers.map(l=>l.keyframes)).toEqual(JSON.parse(JSON.stringify(doc.layers)).map((l:any)=>l.keyframes));});
