"use strict";
const {test}=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const root=path.join(__dirname,"..","www"), read=name=>fs.readFileSync(path.join(root,name),"utf8");
test("supplied two-arrow repeat symbol replaces every review icon",()=>{
 for(const asset of ["assets/iconly/review.svg","assets/icons/review.svg","assets/buttons/review.svg","assets/buttons/start-review.svg"]){
  const svg=read(asset);
  assert.equal((svg.match(/<path d="M(?:42,12|35\.707,37\.293)/g)||[]).length,2,asset);
  assert.doesNotMatch(svg,/<script|<!DOCTYPE|<foreignObject|onload=|(?:href|src)="https?:/i,asset);
 }
 const html=read("index.html");
 assert.equal((html.match(/src="assets\/iconly\/review\.svg"/g)||[]).length,2,"desktop and mobile use the new asset");
 const sw=read("sw.js");
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 for(const asset of ["assets/iconly/review.svg","assets/icons/review.svg","assets/buttons/review.svg","assets/buttons/start-review.svg"])
  assert.ok(sw.includes('"./'+asset+'"'),"precache "+asset);
});
