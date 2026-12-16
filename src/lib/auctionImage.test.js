import { afterEach, describe, expect, it, vi } from "vitest";
import { copySelectedImage } from "./auctionImage.js";

afterEach(() => vi.unstubAllGlobals());

describe("copySelectedImage", () => {
  it("keeps image bytes available after the picker source becomes inaccessible", async () => {
    let available = true;
    const source = {
      name: "lahna.jpg", type: "image/jpeg", size: 3, lastModified: 1,
      arrayBuffer: async () => {
        if (!available) throw new Error("picker access revoked");
        return new Uint8Array([1, 2, 3]).buffer;
      },
    };
    const image = await copySelectedImage(source);
    available = false;
    expect(Array.from(new Uint8Array(await image.arrayBuffer()))).toEqual([1, 2, 3]);
    expect(image.type).toBe("image/jpeg");
  });

  it("reports unreadable picker images without exposing a technical event", async () => {
    await expect(copySelectedImage({ arrayBuffer: async () => { throw new Error("unavailable"); } }))
      .rejects.toThrow("Kuvaa ei voitu lukea puhelimesta");
  });
});

describe("image pixel memory limits", () => {
  it("resizes a high resolution image even when its JPEG is below 5 MB", async () => {
    const { prepareAuctionImage } = await import('./auctionImage.js');
    const bitmap = {width:8000,height:6000,close:vi.fn()};
    let drawnSize;
    const canvas = {width:0,height:0,getContext:()=>({fillRect(){},drawImage(){drawnSize=[canvas.width,canvas.height];}}),toBlob:callback=>callback(new Blob(['small'],{type:'image/jpeg'}))};
    vi.stubGlobal('createImageBitmap',vi.fn(async()=>bitmap));
    vi.stubGlobal('document',{createElement:()=>canvas});
    const result=await prepareAuctionImage(new File(['jpeg'],'photo.jpg',{type:'image/jpeg'}));
    expect(result.name).toBe('photo.jpg');
    expect(drawnSize).toEqual([1920,1440]);
    expect(bitmap.close).toHaveBeenCalledOnce();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });
  it("preserves a small image and releases its decoded buffer", async()=>{
    const {prepareAuctionImage}=await import('./auctionImage.js');
    const bitmap={width:800,height:600,close:vi.fn()};
    vi.stubGlobal('createImageBitmap',vi.fn(async()=>bitmap));
    const file=new File(['jpeg'],'small.png',{type:'image/png'});
    expect(await prepareAuctionImage(file)).toBe(file);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });
  it("releases image and canvas buffers if encoding fails",async()=>{
    const {prepareAuctionImage}=await import('./auctionImage.js');
    const bitmap={width:8000,height:6000,close:vi.fn()};
    const canvas={width:0,height:0,getContext:()=>({fillRect(){},drawImage(){}}),toBlob:callback=>callback(null)};
    vi.stubGlobal('createImageBitmap',vi.fn(async()=>bitmap));vi.stubGlobal('document',{createElement:()=>canvas});
    await expect(prepareAuctionImage(new File(['jpeg'],'large.jpg',{type:'image/jpeg'}))).rejects.toThrow('Kuvan pakkaaminen epäonnistui');
    expect(bitmap.close).toHaveBeenCalledOnce();expect(canvas.width).toBe(0);
  });
});
