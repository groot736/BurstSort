// ZIP32 "store" mode. Keep compressed photo bytes intact and read one file at a time.
const table = Uint32Array.from({length:256},(_,i)=>{
  for(let j=0;j<8;j++) i=(i>>>1)^((i&1)?0xedb88320:0);
  return i>>>0;
});
function record(length, fields) {
  const buf = new Uint8Array(length), view = new DataView(buf.buffer);
  for (const [offset,bits,value] of fields) view['setUint'+bits](offset,value,true);
  return buf;
}
export async function archive(files, progress=()=>{}) {
  if (!files.length || files.length > 300 || files.reduce((sum,f)=>sum+f.size,0)>512*1024**2)
    throw Error('Use JSON export and the copy helper for selections over 512 MiB.');
  let offset=0, centralSize=0;
  const parts=[], directory=[];
  for (const [i,file] of files.entries()) {
    const base=file.name.replace(/[\\/<>:"|?*\u0000-\u001f]/g,'_').slice(-140);
    const name=new TextEncoder().encode(String(i+1).padStart(3,'0')+'-'+base);
    let crc=0xffffffff;
    for (const byte of new Uint8Array(await file.arrayBuffer())) crc=(crc>>>8)^table[(crc^byte)&255];
    const fields=[[4,16,20],[6,16,0x800],[12,16,33],[14,32,~crc],
      [18,32,file.size],[22,32,file.size],[26,16,name.length]];
    const local=record(30,[[0,32,0x04034b50],...fields]);
    const entry=record(46,[[0,32,0x02014b50],[4,16,20],
      ...fields.map(([pos,b,v])=>[pos+2,b,v]),[42,32,offset]]);
    parts.push(local,name,file);
    directory.push(entry,name);
    offset+=30+name.length+file.size;
    centralSize+=46+name.length;
    progress(i+1);
  }
  const end=record(22,[[0,32,0x06054b50],[8,16,files.length],[10,16,files.length],
    [12,32,centralSize],[16,32,offset]]);
  return new Blob([...parts,...directory,end],{type:'application/zip'});
}

export function restore(manifest,frames,groups,radius){
  if (manifest?.version!==1 || manifest.maxDistance!==radius || manifest.groups?.length!==groups.length)
    throw Error('Load the same set and match distance first.');
  const key=f=>JSON.stringify([f.name,f.bytes,f.sha256]);
  const index=new Map(frames.map(f=>[f.id,key(f)]));
  const signature=keys=>JSON.stringify(keys.sort());
  const exported=new Map(manifest.groups.map(g=>[signature(g.files.map(key)),g]));
  return groups.map(({ids})=>{
    const group=exported.get(signature(ids.map(id=>index.get(id))));
    const selected=group?.files.find(f=>f.id===group.selected);
    const id=ids.find(id=>selected?.sha256 && index.get(id)===key(selected));
    if (id===undefined) throw Error('These photos do not match the saved review.');
    return id;
  });
}
