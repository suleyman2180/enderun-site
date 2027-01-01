'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Resolve a proposed path even before the leaf exists. Existing symlinks
// are followed only for checking; no directory is created by this helper.
function prospectiveRealPath(target) {
  let existing=path.resolve(target);
  const missing=[];
  while (true) {
    try {
      fs.lstatSync(existing);
      break;
    } catch (err) {
      if (err.code!=='ENOENT') throw err;
      const parent=path.dirname(existing);
      if (parent===existing) throw err;
      missing.unshift(path.basename(existing));
      existing=parent;
    }
  }
  return path.join(fs.realpathSync(existing),...missing);
}
function contained(root,target){
  const relative=path.relative(root,target);
  return relative==='' || (!path.isAbsolute(relative) && relative!=='..' && !relative.startsWith('..'+path.sep));
}
function privateDataDir(projectRoot,requested){
  const dir=prospectiveRealPath(requested);
  for(const folder of ['assets','images','css','js']){
    const root=prospectiveRealPath(path.join(projectRoot,folder));
    if(contained(root,dir)) throw Error('DATA_DIR herkese açık bir klasör olamaz.');
  }
  return dir;
}
module.exports={privateDataDir};
