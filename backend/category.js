function category(value){
  if(typeof value!=='string')return '';
  return value.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase()
    .replace(/(^|[\s/-])(\p{L})/gu,(_,separator,letter)=>separator+letter.toUpperCase());
}
module.exports=category;
