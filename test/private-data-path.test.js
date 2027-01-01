'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
test('private data guard resolves symlink ancestors before creating directories',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'enderun-path-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  for(const name of ['assets','css','js'])fs.mkdirSync(path.join(root,name));
  fs.symlinkSync('assets',path.join(root,'images'),'dir');
  fs.symlinkSync('assets',path.join(root,'alias'),'dir');
  const {privateDataDir}=require('../server/private-data-path');
  assert.throws(()=>privateDataDir(root,path.join(root,'assets','private')), /herkese açık/);
  assert.throws(()=>privateDataDir(root,path.join(root,'alias','private')), /herkese açık/);
  assert.throws(()=>privateDataDir(root,path.join(root,'images','private')), /herkese açık/);
  assert.equal(fs.existsSync(path.join(root,'assets','private')),false);
  assert.equal(privateDataDir(root,path.join(root,'data','records')),path.join(root,'data','records'));
});
test('a public static root resolving outside the application is still protected',t=>{
  const sandbox=fs.mkdtempSync(path.join(os.tmpdir(),'enderun-path-'));
  t.after(()=>fs.rmSync(sandbox,{recursive:true,force:true}));
  const project=path.join(sandbox,'project'),outside=path.join(sandbox,'static');
  fs.mkdirSync(project);fs.mkdirSync(outside);
  fs.symlinkSync(outside,path.join(project,'assets'),'dir');
  const {privateDataDir}=require('../server/private-data-path');
  assert.throws(()=>privateDataDir(project,path.join(outside,'db')), /herkese açık/);
});
