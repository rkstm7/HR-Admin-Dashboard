/**
 * ============================================================
 *  DELHIVERY — HR & Operations Admin Panel
 *  Google Apps Script Backend  (code.gs)
 *  VERSION 2.0 — Full CRUD for all 25+ frontend actions
 * ============================================================
 *
 *  SETUP (run every time you update this file):
 *  1. Open Google Sheet → Extensions → Apps Script
 *  2. Replace ALL code with this file → Save (Ctrl+S)
 *  3. Run setupSheets() ONCE: Run menu → setupSheets
 *  4. Deploy → NEW deployment → Web app
 *     Execute as: Me | Who has access: Anyone
 *  5. Copy the new URL → paste in .env as VITE_GSHEET_API_KEY
 *
 *  All requests arrive as GET with query params.
 *  Write ops send JSON in ?data= param.
 * ============================================================
 */

// ─────────────────────────────────────────────────────────────
//  SHEET DEFINITIONS — name → headers
// ─────────────────────────────────────────────────────────────

var SHEETS = {
  Users:              ['email','password','role','name','phone','active','permissions'],
  Roles:              ['key','label','description','color','active','permissions','accessScope','modulePermissions'],
  JLMaster:           ['employeeId','name','center','shift','manpowerOwner','vendorName','mobile','aadhar','dob','city','state','status'],
  JLAttendance:       ['date','employeeId','name','center','shift','manpowerOwner','manual','biometric','type'],
  FEMaster:           ['employeeId','name','center','department','shift','manpowerOwner','phone','status'],
  FEAttendance:       ['date','employeeId','name','center','department','shift','manpowerOwner','manual','biometric','type'],
  CenterDirectory:    ['centerId','name','centerCode','city','state','address','status'],
  ShiftTimings:       ['id','center','shift','startTime','endTime','breakMin','graceMin','nextDay','status'],
  Contacts:           ['id','name','center','category','company','mobile','email','status'],
  VendorBills:        ['id','billNo','vendorName','center','billPeriod','billAmount','paidAmount','status'],
  OtherExpenses:      ['id','expenseId','date','center','category','description','amount','paymentStatus','receiptUrl'],
  OperationsTasks:    ['id','title','description','status','priority','frequency','assignedTo','dueDate','center','icon'],
  SupportRequests:    ['id','requestId','employeeId','employeeName','type','center','attendanceDate','issue','status','submittedOn','remarks','resolvedOn','resolvedBy'],
  FESupportRequests:  ['id','requestId','employeeId','employeeName','department','center','attendanceDate','issue','status','submittedOn','remarks','resolvedOn','resolvedBy'],
  JLSupportRequests:  ['id','requestId','employeeId','employeeName','workerType','center','attendanceDate','issue','status','submittedOn','remarks','resolvedOn','resolvedBy'],
  PublicLinks:        ['id','type','center','url','enabled'],
  WorkspaceSettings:  ['key','value'],
  AttendanceSettings: ['key','value'],
  DashboardSummary:   ['date','total','present','mismatch','centers','manual','biometric'],
  DashboardCenters:   ['date','center','fe','jl','total'],
  DashboardChart:     ['date','label','fe','jl'],
  DashboardBilling:   ['month','defcom','vendor','other'],
  FieldReports:       ['id','reportId','date','center','employeeId','employeeName','category','details','status','submittedOn'],
  Inventory:          ['id','itemId','itemName','center','category','quantity','unit','lastUpdated','status'],
};

// ─────────────────────────────────────────────────────────────
//  CORE HELPERS
// ─────────────────────────────────────────────────────────────

function respond(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    var h = SHEETS[name];
    if (h && h.length) {
      sheet.getRange(1, 1, 1, h.length).setValues([h])
           .setFontWeight('bold')
           .setBackground('#d0112b')
           .setFontColor('#ffffff')
           .setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
      sheet.autoResizeColumns(1, h.length);
    }
  }
  return sheet;
}

/** Sheet rows → array of objects (headers = keys, lowercase) */
function toObjects(sheet) {
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0].map(function(h) {
    return String(h).trim().toLowerCase().replace(/\s+/g,'_');
  });
  var out = [];
  for (var i = 1; i < data.length; i++) {
    var row   = data[i];
    var empty = row.every(function(c) { return c === '' || c === null || c === undefined; });
    if (empty) continue;
    var obj = {};
    headers.forEach(function(h, j) {
      obj[h] = (row[j] !== undefined && row[j] !== null) ? String(row[j]).trim() : '';
    });
    out.push(obj);
  }
  return out;
}

/** 0-based column index for a header */
function colOf(sheet, name) {
  var row = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  for (var i = 0; i < row.length; i++) {
    if (String(row[i]).trim().toLowerCase() === name.toLowerCase()) return i;
  }
  return -1;
}

/** header → 1-based column number map */
function hMap(sheet) {
  var row = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
  var m   = {};
  row.forEach(function(h, i) { m[String(h).trim().toLowerCase()] = i + 1; });
  return m;
}

/** 1-based row where col colIdx matches value. -1 if not found */
function findRow(sheet, colIdx, value) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][colIdx]).trim().toLowerCase() ===
        String(value).trim().toLowerCase()) return i + 1;
  }
  return -1;
}

/** Generate a simple unique ID: prefix + timestamp + random */
function genId(prefix) {
  return (prefix || 'ID') + '-' + Date.now() + '-' + Math.floor(Math.random()*1000);
}

/** Update row by matched key column */
function updateRowByKey(sheet, keyCol, keyVal, fieldMap) {
  var ci = colOf(sheet, keyCol);
  var ri = findRow(sheet, ci, keyVal);
  if (ri < 0) return false;
  var hm  = hMap(sheet);
  var row = sheet.getRange(ri, 1, 1, sheet.getLastColumn()).getValues()[0];
  for (var field in fieldMap) {
    var col = hm[field.toLowerCase()];
    if (col) row[col - 1] = fieldMap[field];
  }
  sheet.getRange(ri, 1, 1, row.length).setValues([row]);
  return true;
}

// ─────────────────────────────────────────────────────────────
//  doGet — handles ALL requests
// ─────────────────────────────────────────────────────────────

function doGet(e) {
  var p      = (e && e.parameter) ? e.parameter : {};
  var action = p.action || '';

  try {

    // ══════════════════════════════════════════════════════════
    //  ROLES — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getRoles') {
      return respond(toObjects(getSheet('Roles')).map(function(r) {
        var perms = {}, modPerms = {};
        try { perms    = JSON.parse(r.permissions        || '{}'); } catch(x) {}
        try { modPerms = JSON.parse(r.modulepermissions  || '{}'); } catch(x) {}
        return {
          key:               r.key         || '',
          label:             r.label       || '',
          description:       r.description || '',
          color:             r.color       || 'blue',
          active:            r.active !== 'false',
          accessScope:       r.accessscope || 'all_centers',
          permissions:       perms,
          modulePermissions: modPerms,
        };
      }));
    }

    if (action === 'saveRole') {
      var d     = JSON.parse(p.data || '{}');
      var sheet = getSheet('Roles');
      var ci    = colOf(sheet, 'key');
      var ri    = findRow(sheet, ci, d.key || '');
      var permsStr    = typeof d.permissions       === 'string' ? d.permissions       : JSON.stringify(d.permissions       || {});
      var modPermsStr = typeof d.modulePermissions === 'string' ? d.modulePermissions : JSON.stringify(d.modulePermissions || {});
      var activeStr   = (d.active === 'true' || d.active === true) ? 'true' : 'false';
      if (ri > 0) {
        var hm  = hMap(sheet);
        var row = sheet.getRange(ri,1,1,sheet.getLastColumn()).getValues()[0];
        var upd = { label:d.label||'', description:d.description||'', color:d.color||'blue',
                    active:activeStr, permissions:permsStr, accessscope:d.accessScope||'all_centers',
                    modulepermissions:modPermsStr };
        for (var f in upd) { if (hm[f]) row[hm[f]-1] = upd[f]; }
        sheet.getRange(ri,1,1,row.length).setValues([row]);
      } else {
        sheet.appendRow([(d.key||'').trim(),(d.label||'').trim(),(d.description||'').trim(),
          (d.color||'blue').trim(),activeStr,permsStr,(d.accessScope||'all_centers'),modPermsStr]);
        sheet.autoResizeColumns(1, sheet.getLastColumn());
      }
      return respond({ success:true });
    }

    if (action === 'deleteRole') {
      var sheet = getSheet('Roles');
      var ri    = findRow(sheet, colOf(sheet,'key'), p.key||'');
      if (ri < 0) return respond({ success:false, error:'Role not found.' });
      sheet.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  USERS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getUsers') {
      return respond(toObjects(getSheet('Users')).map(function(u) {
        var perms = {};
        try { perms = JSON.parse(u.permissions || '{}'); } catch(x) {}
        return { email:u.email||'', role:u.role||'', name:u.name||'',
                 phone:u.phone||'', active:u.active||'true', permissions:perms };
      }));
    }

    if (action === 'addUser') {
      var d     = JSON.parse(p.data || '{}');
      var sheet = getSheet('Users');
      if (findRow(sheet, 0, d.email||'') > 0)
        return respond({ success:false, error:'Email already exists.' });
      sheet.appendRow([(d.email||'').toLowerCase().trim(),(d.password||'').trim(),
        (d.role||'field_executive').toLowerCase().trim(),(d.name||'').trim(),
        (d.phone||'').trim(), d.active!=='false'?'true':'false','{}']);
      sheet.autoResizeColumns(1, sheet.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateUser') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('Users');
      var ri = findRow(sh, 0, d.email||'');
      if (ri < 0) return respond({ success:false, error:'User not found.' });
      var hm  = hMap(sh);
      var row = sh.getRange(ri,1,1,sh.getLastColumn()).getValues()[0];
      var upd = { name:d.name, role:d.role, phone:d.phone, active:d.active };
      for (var f in upd) { if (upd[f]!==undefined && hm[f]) row[hm[f]-1]=upd[f]; }
      if (d.password && d.password.trim() && hm['password'])
        row[hm['password']-1] = d.password.trim();
      sh.getRange(ri,1,1,row.length).setValues([row]);
      return respond({ success:true });
    }

    if (action === 'deleteUser') {
      var sh = getSheet('Users');
      var ri = findRow(sh, 0, (p.email||'').toLowerCase().trim());
      if (ri < 0) return respond({ success:false, error:'User not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    if (action === 'updatePermissions') {
      var sh  = getSheet('Users');
      var ri  = findRow(sh, 0, (p.email||'').toLowerCase().trim());
      if (ri < 0) return respond({ success:false, error:'User not found.' });
      var hm  = hMap(sh);
      var col = hm['permissions'] || (sh.getLastColumn() + 1);
      if (!hm['permissions']) {
        sh.getRange(1,col).setValue('permissions')
          .setFontWeight('bold').setBackground('#d0112b').setFontColor('#ffffff');
      }
      sh.getRange(ri,col).setValue(p.permissions || '{}');
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  JL MASTER — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getJLMaster') {
      return respond(toObjects(getSheet('JLMaster')).map(function(r) {
        return { employeeId:r.employeeid||'', name:r.name||'', center:r.center||'',
                 shift:r.shift||'', manpowerOwner:r.manpowerowner||'',
                 vendorName:r.vendorname||'', mobile:r.mobile||'', aadhar:r.aadhar||'',
                 dob:r.dob||'', city:r.city||'', state:r.state||'', status:r.status||'Active' };
      }));
    }

    if (action === 'addJLEmployee') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('JLMaster');
      if (!d.employeeId) {
        d.employeeId = 'JL' + String(1000 + sh.getLastRow()).padStart(4,'0');
      }
      if (findRow(sh, colOf(sh,'employeeid'), d.employeeId) > 0)
        return respond({ success:false, error:'Employee ID already exists.' });
      sh.appendRow([d.employeeId||'',d.name||'',d.center||'',d.shift||'',
        d.manpowerOwner||'',d.vendorName||'',d.mobile||'',d.aadhar||'',
        d.dob||'',d.city||'',d.state||'',d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateJLEmployee') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('JLMaster');
      var ok = updateRowByKey(sh,'employeeid',d.employeeId||'', {
        name:d.name, center:d.center, shift:d.shift, manpowerowner:d.manpowerOwner,
        vendorname:d.vendorName, mobile:d.mobile, aadhar:d.aadhar,
        dob:d.dob, city:d.city, state:d.state, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Employee not found.'});
    }

    if (action === 'deleteJLEmployee') {
      var sh = getSheet('JLMaster');
      var ri = findRow(sh, colOf(sh,'employeeid'), p.employeeId||'');
      if (ri < 0) return respond({ success:false, error:'Employee not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  JL ATTENDANCE
    // ══════════════════════════════════════════════════════════

    if (action === 'getJLAttendance') {
      var rows = toObjects(getSheet('JLAttendance'));
      var df   = (p.date||'').trim().toLowerCase();
      if (df) rows = rows.filter(function(r){ return r.date.toLowerCase()===df; });
      return respond(rows.map(function(r){
        return { date:r.date||'', employeeId:r.employeeid||'', name:r.name||'',
                 center:r.center||'', shift:r.shift||'', manpowerOwner:r.manpowerowner||'',
                 manual:r.manual||'false', biometric:r.biometric||'false', type:r.type||'regular' };
      }));
    }

    if (action === 'markJLAttendance') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('JLAttendance');
      var hm = hMap(sh);
      var data = sh.getDataRange().getValues();
      var ri = -1;
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][(hm['date']||1)-1]).trim().toLowerCase() === String(d.date||'').trim().toLowerCase() &&
            String(data[i][(hm['employeeid']||2)-1]).trim().toLowerCase() === String(d.employeeId||'').trim().toLowerCase()) {
          ri = i + 1; break;
        }
      }
      if (ri > 0) {
        var row = sh.getRange(ri,1,1,sh.getLastColumn()).getValues()[0];
        var upd = { manual:d.manual, biometric:d.biometric, name:d.name,
                    center:d.center, shift:d.shift, manpowerowner:d.manpowerOwner };
        for (var f in upd) { if (upd[f]!==undefined && hm[f]) row[hm[f]-1]=upd[f]; }
        sh.getRange(ri,1,1,row.length).setValues([row]);
      } else {
        sh.appendRow([d.date||'',d.employeeId||'',d.name||'',d.center||'',
          d.shift||'',d.manpowerOwner||'',d.manual||'false',d.biometric||'false',d.type||'regular']);
      }
      return respond({ success:true });
    }

    if (action === 'addAdhocJL') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('JLAttendance');
      var prefix  = 'JL-ADH-' + (d.center||'').replace(/\s+/g,'').substring(0,3).toUpperCase() + '-';
      var adhocId = prefix + String(sh.getLastRow()).padStart(3,'0');
      sh.appendRow([d.date||'',adhocId,d.name||'',d.center||'',
        d.shift||'',d.manpowerOwner||'',d.manual||'false',d.biometric||'false','adhoc']);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  FE MASTER — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getFEMaster') {
      return respond(toObjects(getSheet('FEMaster')).map(function(r){
        return { employeeId:r.employeeid||'', name:r.name||'', center:r.center||'',
                 department:r.department||'', shift:r.shift||'',
                 manpowerOwner:r.manpowerowner||'', phone:r.phone||'', status:r.status||'Active' };
      }));
    }

    if (action === 'addFEEmployee') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('FEMaster');
      if (!d.employeeId) d.employeeId = 'FE' + String(1000+sh.getLastRow()).padStart(4,'0');
      if (findRow(sh, colOf(sh,'employeeid'), d.employeeId) > 0)
        return respond({ success:false, error:'Employee ID already exists.' });
      sh.appendRow([d.employeeId||'',d.name||'',d.center||'',d.department||'',
        d.shift||'',d.manpowerOwner||'',d.phone||'',d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateFEEmployee') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('FEMaster');
      var ok = updateRowByKey(sh,'employeeid',d.employeeId||'',{
        name:d.name, center:d.center, department:d.department, shift:d.shift,
        manpowerowner:d.manpowerOwner, phone:d.phone, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Employee not found.'});
    }

    if (action === 'deleteFEEmployee') {
      var sh = getSheet('FEMaster');
      var ri = findRow(sh, colOf(sh,'employeeid'), p.employeeId||'');
      if (ri < 0) return respond({ success:false, error:'Employee not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  FE ATTENDANCE
    // ══════════════════════════════════════════════════════════

    if (action === 'getFEAttendance') {
      var rows = toObjects(getSheet('FEAttendance'));
      var df   = (p.date||'').trim().toLowerCase();
      if (df) rows = rows.filter(function(r){ return r.date.toLowerCase()===df; });
      return respond(rows.map(function(r){
        return { date:r.date||'', employeeId:r.employeeid||'', name:r.name||'',
                 center:r.center||'', department:r.department||'', shift:r.shift||'',
                 manpowerOwner:r.manpowerowner||'', manual:r.manual||'false',
                 biometric:r.biometric||'false', type:r.type||'regular' };
      }));
    }

    if (action === 'markFEAttendance') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('FEAttendance');
      var hm = hMap(sh);
      var data = sh.getDataRange().getValues();
      var ri = -1;
      for (var i = 1; i < data.length; i++) {
        if (String(data[i][(hm['date']||1)-1]).trim().toLowerCase()===String(d.date||'').trim().toLowerCase() &&
            String(data[i][(hm['employeeid']||2)-1]).trim().toLowerCase()===String(d.employeeId||'').trim().toLowerCase()) {
          ri = i+1; break;
        }
      }
      if (ri > 0) {
        var row = sh.getRange(ri,1,1,sh.getLastColumn()).getValues()[0];
        var upd = { manual:d.manual, biometric:d.biometric, name:d.name, center:d.center,
                    department:d.department, shift:d.shift, manpowerowner:d.manpowerOwner };
        for (var f in upd) { if (upd[f]!==undefined && hm[f]) row[hm[f]-1]=upd[f]; }
        sh.getRange(ri,1,1,row.length).setValues([row]);
      } else {
        sh.appendRow([d.date||'',d.employeeId||'',d.name||'',d.center||'',
          d.department||'',d.shift||'',d.manpowerOwner||'',
          d.manual||'false',d.biometric||'false',d.type||'regular']);
      }
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  CENTER DIRECTORY — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getCenterDirectory') {
      return respond(toObjects(getSheet('CenterDirectory')).map(function(r){
        return { centerId:r.centerid||'', name:r.name||'', centerCode:r.centercode||'',
                 city:r.city||'', state:r.state||'', address:r.address||'', status:r.status||'Active' };
      }));
    }

    if (action === 'addCenter') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('CenterDirectory');
      if (!d.centerId) d.centerId = genId('CTR');
      sh.appendRow([d.centerId||'',d.name||'',d.centerCode||'',
        d.city||'',d.state||'',d.address||'',d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateCenter') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('CenterDirectory');
      var ok = updateRowByKey(sh,'centerid',d.centerId||'',{
        name:d.name, centercode:d.centerCode, city:d.city,
        state:d.state, address:d.address, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Center not found.'});
    }

    if (action === 'deleteCenter') {
      var sh = getSheet('CenterDirectory');
      var ri = findRow(sh, colOf(sh,'centerid'), p.centerId||'');
      if (ri < 0) return respond({ success:false, error:'Center not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  SHIFT TIMINGS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getShiftTimings') {
      return respond(toObjects(getSheet('ShiftTimings')).map(function(r){
        return { id:r.id||'', center:r.center||'', shift:r.shift||'',
                 startTime:r.starttime||'', endTime:r.endtime||'',
                 breakMin:r.breakmin||'', graceMin:r.gracemin||'',
                 nextDay:r.nextday||'false', status:r.status||'Active' };
      }));
    }

    if (action === 'saveShiftTiming') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('ShiftTimings');
      if (!d.id) d.id = genId('SHF');
      sh.appendRow([d.id,d.center||'',d.shift||'',d.startTime||'',d.endTime||'',
        d.breakMin||'',d.graceMin||'',d.nextDay||'false',d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateShiftTiming') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('ShiftTimings');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        center:d.center, shift:d.shift, starttime:d.startTime, endtime:d.endTime,
        breakmin:d.breakMin, gracemin:d.graceMin, nextday:d.nextDay, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Shift not found.'});
    }

    if (action === 'deleteShiftTiming') {
      var sh = getSheet('ShiftTimings');
      var ri = findRow(sh, colOf(sh,'id'), p.id||'');
      if (ri < 0) return respond({ success:false, error:'Shift not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    if (action === 'getShiftNames') {
      var rows = toObjects(getSheet('ShiftTimings'));
      var seen = {}; var names = [];
      rows.forEach(function(r){ var n = r.shift||''; if(n && !seen[n]){ seen[n]=1; names.push(n); } });
      return respond(names);
    }

    // ══════════════════════════════════════════════════════════
    //  CONTACTS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getContacts') {
      return respond(toObjects(getSheet('Contacts')).map(function(r){
        return { id:r.id||'', name:r.name||'', center:r.center||'', category:r.category||'',
                 company:r.company||'', mobile:r.mobile||'', email:r.email||'', status:r.status||'Active' };
      }));
    }

    if (action === 'addContact') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('Contacts');
      if (!d.id) d.id = genId('CON');
      sh.appendRow([d.id,d.name||'',d.center||'',d.category||'',
        d.company||'',d.mobile||'',d.email||'',d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateContact') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('Contacts');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        name:d.name, center:d.center, category:d.category,
        company:d.company, mobile:d.mobile, email:d.email, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Contact not found.'});
    }

    if (action === 'deleteContact') {
      var sh = getSheet('Contacts');
      var ri = findRow(sh, colOf(sh,'id'), p.id||'');
      if (ri < 0) return respond({ success:false, error:'Contact not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  VENDOR BILLS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getVendorBills') {
      return respond(toObjects(getSheet('VendorBills')).map(function(r){
        return { id:r.id||'', billNo:r.billno||'', vendorName:r.vendorname||'',
                 center:r.center||'', billPeriod:r.billperiod||'',
                 billAmount:Number(r.billamount)||0, paidAmount:Number(r.paidamount)||0,
                 status:r.status||'Pending' };
      }));
    }

    if (action === 'addVendorBill') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('VendorBills');
      if (!d.id) d.id = genId('VB');
      if (!d.billNo) d.billNo = 'VB-' + String(sh.getLastRow()).padStart(3,'0');
      sh.appendRow([d.id,d.billNo||'',d.vendorName||'',d.center||'',
        d.billPeriod||'',d.billAmount||0,d.paidAmount||0,d.status||'Pending']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateVendorBill') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('VendorBills');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        vendorname:d.vendorName, center:d.center, billperiod:d.billPeriod,
        billamount:d.billAmount, paidamount:d.paidAmount, status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Bill not found.'});
    }

    if (action === 'deleteVendorBill') {
      var sh = getSheet('VendorBills');
      var ri = findRow(sh, colOf(sh,'id'), p.billId||'');
      if (ri < 0) return respond({ success:false, error:'Bill not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  OTHER EXPENSES — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getOtherExpenses') {
      return respond(toObjects(getSheet('OtherExpenses')).map(function(r){
        return { id:r.id||'', expenseId:r.expenseid||'', date:r.date||'',
                 center:r.center||'', category:r.category||'',
                 description:r.description||'', amount:Number(r.amount)||0,
                 paymentStatus:r.paymentstatus||'Pending', receiptUrl:r.receipturl||'' };
      }));
    }

    if (action === 'addOtherExpense') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('OtherExpenses');
      if (!d.id) d.id = genId('EXP');
      if (!d.expenseId) d.expenseId = 'EXP-' + String(sh.getLastRow()).padStart(3,'0');
      sh.appendRow([d.id,d.expenseId||'',d.date||'',d.center||'',d.category||'',
        d.description||'',d.amount||0,d.paymentStatus||'Pending',d.receiptUrl||'']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateOtherExpense') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('OtherExpenses');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        date:d.date, center:d.center, category:d.category, description:d.description,
        amount:d.amount, paymentstatus:d.paymentStatus, receipturl:d.receiptUrl });
      return respond(ok ? {success:true} : {success:false,error:'Expense not found.'});
    }

    if (action === 'deleteOtherExpense') {
      var sh = getSheet('OtherExpenses');
      var ri = findRow(sh, colOf(sh,'id'), p.expenseId||'');
      if (ri < 0) return respond({ success:false, error:'Expense not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  OPERATIONS TASKS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getOperationsTasks') {
      return respond(toObjects(getSheet('OperationsTasks')).map(function(r){
        return { id:r.id||'', title:r.title||'', description:r.description||'',
                 status:r.status||'Pending', priority:r.priority||'Medium',
                 frequency:r.frequency||'', assignedTo:r.assignedto||'',
                 dueDate:r.duedate||'', center:r.center||'', icon:r.icon||'📋' };
      }));
    }

    if (action === 'addOperationsTask') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('OperationsTasks');
      if (!d.id) d.id = genId('TSK');
      sh.appendRow([d.id,d.title||'',d.description||'',d.status||'Pending',
        d.priority||'Medium',d.frequency||'',d.assignedTo||'',
        d.dueDate||'',d.center||'',d.icon||'📋']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateOperationsTask') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('OperationsTasks');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        title:d.title, description:d.description, status:d.status,
        priority:d.priority, frequency:d.frequency, assignedto:d.assignedTo,
        duedate:d.dueDate, center:d.center, icon:d.icon });
      return respond(ok ? {success:true} : {success:false,error:'Task not found.'});
    }

    if (action === 'deleteOperationsTask') {
      var sh = getSheet('OperationsTasks');
      var ri = findRow(sh, colOf(sh,'id'), p.taskId||'');
      if (ri < 0) return respond({ success:false, error:'Task not found.' });
      sh.deleteRow(ri);
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  SUPPORT REQUESTS (All / FE / JL) — Read + Resolve
    // ══════════════════════════════════════════════════════════

    function mapRequest(r) {
      return { id:r.id||'', requestId:r.requestid||'', employeeId:r.employeeid||'',
               employeeName:r.employeename||'', type:r.type||'', department:r.department||'',
               workerType:r.workertype||'', center:r.center||'',
               attendanceDate:r.attendancedate||'', issue:r.issue||'',
               status:r.status||'Pending', submittedOn:r.submittedon||'',
               remarks:r.remarks||'', resolvedOn:r.resolvedon||'', resolvedBy:r.resolvedby||'' };
    }

    function resolveRequest(sheetName, requestId, remarks) {
      var sh = getSheet(sheetName);
      var ri = findRow(sh, colOf(sh,'requestid'), requestId||'');
      if (ri < 0) return false;
      var hm  = hMap(sh);
      var row = sh.getRange(ri,1,1,sh.getLastColumn()).getValues()[0];
      var now = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
      if (hm['status'])     row[hm['status']-1]     = 'Resolved';
      if (hm['remarks'])    row[hm['remarks']-1]     = remarks||'';
      if (hm['resolvedon']) row[hm['resolvedon']-1]  = now;
      sh.getRange(ri,1,1,row.length).setValues([row]);
      return true;
    }

    if (action === 'getSupportRequests') {
      return respond(toObjects(getSheet('SupportRequests')).map(mapRequest));
    }
    if (action === 'resolveSupportRequest') {
      var ok = resolveRequest('SupportRequests', p.requestId||'', p.remarks||'');
      return respond(ok ? {success:true} : {success:false,error:'Request not found.'});
    }
    if (action === 'deleteSupportRequest') {
      var sh = getSheet('SupportRequests');
      var ri = findRow(sh, colOf(sh,'requestid'), p.requestId||'');
      if (ri < 0) return respond({ success:false, error:'Request not found.' });
      sh.deleteRow(ri); return respond({ success:true });
    }

    if (action === 'getFESupportRequests') {
      return respond(toObjects(getSheet('FESupportRequests')).map(mapRequest));
    }
    if (action === 'resolveFERequest') {
      var ok = resolveRequest('FESupportRequests', p.requestId||'', p.remarks||'');
      return respond(ok ? {success:true} : {success:false,error:'Request not found.'});
    }
    if (action === 'deleteFERequest') {
      var sh = getSheet('FESupportRequests');
      var ri = findRow(sh, colOf(sh,'requestid'), p.requestId||'');
      if (ri < 0) return respond({ success:false, error:'Request not found.' });
      sh.deleteRow(ri); return respond({ success:true });
    }

    if (action === 'getJLSupportRequests') {
      return respond(toObjects(getSheet('JLSupportRequests')).map(mapRequest));
    }
    if (action === 'resolveJLRequest') {
      var ok = resolveRequest('JLSupportRequests', p.requestId||'', p.remarks||'');
      return respond(ok ? {success:true} : {success:false,error:'Request not found.'});
    }
    if (action === 'deleteJLRequest') {
      var sh = getSheet('JLSupportRequests');
      var ri = findRow(sh, colOf(sh,'requestid'), p.requestId||'');
      if (ri < 0) return respond({ success:false, error:'Request not found.' });
      sh.deleteRow(ri); return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  PUBLIC FORM SUBMISSIONS (FE + JL)
    // ══════════════════════════════════════════════════════════

    if (action === 'submitFEPublicForm') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('FESupportRequests');
      var reqId = 'FE-REQ-' + Date.now();
      var now   = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

      // Try to match employee from FEMaster by ID or phone
      var empName = '';
      var empId   = (d.employeeId || '').trim();
      var dept    = '';
      var center  = '';
      try {
        var master = toObjects(getSheet('FEMaster'));
        var match  = master.filter(function(r){
          return (empId && r.employeeid && r.employeeid.toLowerCase() === empId.toLowerCase()) ||
                 (d.phone && r.phone && r.phone.replace(/\D/g,'') === (d.phone||'').replace(/\D/g,''));
        })[0];
        if (match) {
          empName = match.name           || '';
          empId   = match.employeeid     || empId;
          center  = match.center         || '';
          dept    = match.department     || '';   // FM / LM — from FEMaster
        }
      } catch(x) {}

      // Fallback: use whatever the user typed
      if (!empName) empName = empId || d.phone || 'Unknown';
      if (!dept)    dept    = 'FE';   // default if master record not found

      // Format attendanceDate: "2026-12-23" → "23 Dec 2026"
      // Prefix with apostrophe so GSheet stores as text, not a Date object
      var rawDate = d.attendanceDate || '';
      var fmtDate = rawDate;
      try {
        if (rawDate && rawDate.indexOf('T') === -1 && rawDate.indexOf(' ') === -1) {
          var parts  = rawDate.split('-');
          var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          fmtDate = parts[2] + ' ' + months[parseInt(parts[1],10)-1] + ' ' + parts[0];
        }
      } catch(x) {}

      var statusLabel = d.status === 'P' ? 'Present — Attendance not marked'
                      : d.status === 'A' ? 'Absent — Incorrect absent marking'
                      : 'Unknown — Status unclear';

      sh.appendRow([
        genId('FE'),   // id
        reqId,         // requestId
        empId,         // employeeId
        empName,       // employeeName
        dept,          // department  → always 'FE'
        center,        // center
        fmtDate,       // attendanceDate  → "23 Dec 2026"
        statusLabel,   // issue
        'Pending',     // status
        now,           // submittedOn
        d.remark || '',// remarks
        '',            // resolvedOn
        '',            // resolvedBy
      ]);
      sh.autoResizeColumns(1, sh.getLastColumn());

      // Mirror to master SupportRequests
      var sr = getSheet('SupportRequests');
      sr.appendRow([genId('SR'), reqId, empId, empName, 'FE', center,
        fmtDate, statusLabel, 'Pending', now, d.remark||'','','']);

      return respond({ success:true, requestId: reqId });
    }

    if (action === 'submitJLPublicForm') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('JLSupportRequests');
      var reqId = 'JL-REQ-' + Date.now();
      var now   = new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

      var empName    = '';
      var empId      = (d.employeeId || '').trim();
      var workerType = 'JL';
      var center     = '';
      try {
        var master = toObjects(getSheet('JLMaster'));
        var match  = master.filter(function(r){
          return (empId && r.employeeid && r.employeeid.toLowerCase() === empId.toLowerCase()) ||
                 (d.phone && r.mobile && r.mobile.replace(/\D/g,'') === (d.phone||'').replace(/\D/g,''));
        })[0];
        if (match) {
          empName    = match.name       || '';
          empId      = match.employeeid || empId;
          center     = match.center     || '';
          // JLMaster has no workerType column — 'JL' is the role itself
        }
      } catch(x) {}

      if (!empName) empName = empId || d.phone || 'Unknown';

      // Format attendanceDate: "2026-12-23" → "23 Dec 2026"
      var rawDate = d.attendanceDate || '';
      var fmtDate = rawDate;
      try {
        if (rawDate && rawDate.indexOf('T') === -1 && rawDate.indexOf(' ') === -1) {
          var parts  = rawDate.split('-');
          var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
          fmtDate = parts[2] + ' ' + months[parseInt(parts[1],10)-1] + ' ' + parts[0];
        }
      } catch(x) {}

      var statusLabel = d.status === 'P' ? 'Present — Attendance not marked'
                      : d.status === 'A' ? 'Absent — Incorrect absent marking'
                      : 'Unknown — Status unclear';

      sh.appendRow([
        genId('JL'),   // id
        reqId,         // requestId
        empId,         // employeeId
        empName,       // employeeName
        workerType,    // workerType → always 'JL'
        center,        // center
        fmtDate,       // attendanceDate → "23 Dec 2026"
        statusLabel,   // issue
        'Pending',     // status
        now,           // submittedOn
        d.remark || '',// remarks
        '',            // resolvedOn
        '',            // resolvedBy
      ]);
      sh.autoResizeColumns(1, sh.getLastColumn());

      // Mirror to master SupportRequests
      var sr = getSheet('SupportRequests');
      sr.appendRow([genId('SR'), reqId, empId, empName, 'JL', center,
        fmtDate, statusLabel, 'Pending', now, d.remark||'','','']);

      return respond({ success:true, requestId: reqId });
    }

    if (action === 'getResolvedRequests') {
      var fe = toObjects(getSheet('FESupportRequests')).filter(function(r){ return r.status==='Resolved'; }).map(function(r){ return Object.assign(mapRequest(r),{type:'FE'}); });
      var jl = toObjects(getSheet('JLSupportRequests')).filter(function(r){ return r.status==='Resolved'; }).map(function(r){ return Object.assign(mapRequest(r),{type:'JL'}); });
      return respond(fe.concat(jl));
    }

    // ══════════════════════════════════════════════════════════
    //  PUBLIC LINKS
    // ══════════════════════════════════════════════════════════

    if (action === 'getPublicLinks') {
      return respond(toObjects(getSheet('PublicLinks')).map(function(r){
        return { id:r.id||'', type:r.type||'', center:r.center||'',
                 url:r.url||'', enabled:r.enabled!=='false' };
      }));
    }

    if (action === 'savePublicLink') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('PublicLinks');
      if (!d.id) d.id = genId('LNK');
      var base = SpreadsheetApp.getActiveSpreadsheet().getUrl().replace('/edit','');
      var url  = d.url || (base + '/support/' + (d.type||'').toLowerCase() + '/' + (d.center||'').replace(/\s+/g,'-').toLowerCase());
      sh.appendRow([d.id, d.type||'', d.center||'', url, 'true']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'togglePublicLink') {
      var sh = getSheet('PublicLinks');
      var ok = updateRowByKey(sh,'id',p.id||'',{ enabled:p.enabled||'false' });
      return respond(ok ? {success:true} : {success:false,error:'Link not found.'});
    }

    // ══════════════════════════════════════════════════════════
    //  GLOBAL FORM ACCESS
    // ══════════════════════════════════════════════════════════

    if (action === 'getGlobalFormAccess') {
      var rows = toObjects(getSheet('WorkspaceSettings'));
      var fe   = rows.find(function(r){ return r.key==='formAccess_fe'; });
      var jl   = rows.find(function(r){ return r.key==='formAccess_jl'; });
      return respond({
        fe: !fe || fe.value !== 'false',
        jl: !jl || jl.value !== 'false',
      });
    }

    if (action === 'setGlobalFormAccess') {
      var sh  = getSheet('WorkspaceSettings');
      var key = 'formAccess_' + (p.type||'fe');
      var ci  = colOf(sh,'key');
      var ri  = findRow(sh, ci, key);
      if (ri > 0) {
        sh.getRange(ri, colOf(sh,'value')+1).setValue(p.enabled||'true');
      } else {
        sh.appendRow([key, p.enabled||'true']);
      }
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  WORKSPACE & ATTENDANCE SETTINGS
    // ══════════════════════════════════════════════════════════

    if (action === 'getWorkspaceSettings') {
      var rows = toObjects(getSheet('WorkspaceSettings'));
      var out  = {};
      rows.forEach(function(r){ if (r.key && !r.key.startsWith('formAccess_')) out[r.key]=r.value; });
      return respond(out);
    }

    if (action === 'saveWorkspaceSettings') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('WorkspaceSettings');
      var ci = colOf(sh,'key');
      for (var k in d) {
        var ri = findRow(sh, ci, k);
        if (ri > 0) {
          sh.getRange(ri, colOf(sh,'value')+1).setValue(d[k]);
        } else {
          sh.appendRow([k, d[k]]);
        }
      }
      return respond({ success:true });
    }

    if (action === 'getAttendanceSettings') {
      var rows = toObjects(getSheet('AttendanceSettings'));
      var out  = {};
      rows.forEach(function(r){ if (r.key) out[r.key]=r.value; });
      return respond(out);
    }

    if (action === 'saveAttendanceSettings') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('AttendanceSettings');
      var ci = colOf(sh,'key');
      for (var k in d) {
        var ri = findRow(sh, ci, k);
        if (ri > 0) {
          sh.getRange(ri, colOf(sh,'value')+1).setValue(String(d[k]));
        } else {
          sh.appendRow([k, String(d[k])]);
        }
      }
      return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  DASHBOARD SUMMARY
    // ══════════════════════════════════════════════════════════

    if (action === 'getDashboardSummary') {
      // Build live summary from attendance sheets for the given date
      var df  = (p.date||'').trim().toLowerCase();
      var jla = toObjects(getSheet('JLAttendance'));
      var fea = toObjects(getSheet('FEAttendance'));
      if (df) { jla = jla.filter(function(r){ return r.date.toLowerCase()===df; }); }
      if (df) { fea = fea.filter(function(r){ return r.date.toLowerCase()===df; }); }
      var all = jla.concat(fea);
      var present   = all.filter(function(r){ return r.manual==='true'||r.biometric==='true'; }).length;
      var manual    = all.filter(function(r){ return r.manual==='true'; }).length;
      var biometric = all.filter(function(r){ return r.biometric==='true'; }).length;
      var mismatch  = all.filter(function(r){ return (r.manual==='true')!==(r.biometric==='true'); }).length;
      var jlm       = toObjects(getSheet('JLMaster'));
      var fem       = toObjects(getSheet('FEMaster'));
      var dirs      = toObjects(getSheet('CenterDirectory'));
      return respond({
        total:     jlm.length + fem.length,
        present:   present,
        mismatch:  mismatch,
        centers:   dirs.filter(function(d){ return d.status==='Active'; }).length,
        manual:    manual,
        biometric: biometric,
      });
    }

    if (action === 'getDashboardCenters') {
      var df   = (p.date||'').trim().toLowerCase();
      var jla  = toObjects(getSheet('JLAttendance'));
      var fea  = toObjects(getSheet('FEAttendance'));
      if (df) { jla = jla.filter(function(r){ return r.date.toLowerCase()===df; }); }
      if (df) { fea = fea.filter(function(r){ return r.date.toLowerCase()===df; }); }
      var centerMap = {};
      jla.forEach(function(r){ var c=r.center||'Other'; if(!centerMap[c]) centerMap[c]={fe:0,jl:0}; centerMap[c].jl++; });
      fea.forEach(function(r){ var c=r.center||'Other'; if(!centerMap[c]) centerMap[c]={fe:0,jl:0}; centerMap[c].fe++; });
      var out = [];
      for (var c in centerMap) {
        out.push({ name:c, center:c, fe:centerMap[c].fe, jl:centerMap[c].jl, total:centerMap[c].fe+centerMap[c].jl });
      }
      return respond(out);
    }

    if (action === 'getDashboardChart') {
      // Last 7 days attendance count per day
      var jla  = toObjects(getSheet('JLAttendance'));
      var fea  = toObjects(getSheet('FEAttendance'));
      var days = {};
      jla.concat(fea).forEach(function(r){
        var d = r.date||''; if (!d) return;
        if (!days[d]) days[d]={fe:0,jl:0};
        // FE if has department field, else JL
        if (r.department) days[d].fe++; else days[d].jl++;
      });
      var out = [];
      var keys = Object.keys(days).sort().slice(-7);
      keys.forEach(function(k){ out.push({ date:k, label:k, fe:days[k].fe, jl:days[k].jl }); });
      return respond(out);
    }

    if (action === 'getDashboardBilling') {
      var vb  = toObjects(getSheet('VendorBills'));
      var exp = toObjects(getSheet('OtherExpenses'));
      var vendor = vb.reduce(function(s,r){ return s+Number(r.billamount||0); },0);
      var other  = exp.reduce(function(s,r){ return s+Number(r.amount||0); },0);
      return respond({ defcom:0, vendor:vendor, other:other });
    }

    // ══════════════════════════════════════════════════════════
    //  FIELD REPORTS — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getFieldReports') {
      return respond(toObjects(getSheet('FieldReports')).map(function(r){
        return { id:r.id||'', reportId:r.reportid||'', date:r.date||'',
                 center:r.center||'', employeeId:r.employeeid||'', employeeName:r.employeename||'',
                 category:r.category||'', details:r.details||'', status:r.status||'', submittedOn:r.submittedon||'' };
      }));
    }

    if (action === 'addFieldReport') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('FieldReports');
      if (!d.id) d.id = genId('RPT');
      sh.appendRow([d.id,d.reportId||'',d.date||'',d.center||'',
        d.employeeId||'',d.employeeName||'',d.category||'',d.details||'',
        d.status||'Submitted',d.submittedOn||new Date().toLocaleDateString('en-IN')]);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'deleteFieldReport') {
      var sh = getSheet('FieldReports');
      var ri = findRow(sh, colOf(sh,'id'), p.id||'');
      if (ri < 0) return respond({ success:false, error:'Report not found.' });
      sh.deleteRow(ri); return respond({ success:true });
    }

    // ══════════════════════════════════════════════════════════
    //  INVENTORY — CRUD
    // ══════════════════════════════════════════════════════════

    if (action === 'getInventory') {
      return respond(toObjects(getSheet('Inventory')).map(function(r){
        return { id:r.id||'', itemId:r.itemid||'', itemName:r.itemname||'',
                 center:r.center||'', category:r.category||'', quantity:Number(r.quantity)||0,
                 unit:r.unit||'', lastUpdated:r.lastupdated||'', status:r.status||'Active' };
      }));
    }

    if (action === 'addInventoryItem') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('Inventory');
      if (!d.id) d.id = genId('INV');
      sh.appendRow([d.id,d.itemId||'',d.itemName||'',d.center||'',
        d.category||'',d.quantity||0,d.unit||'',
        new Date().toLocaleDateString('en-IN'),d.status||'Active']);
      sh.autoResizeColumns(1,sh.getLastColumn());
      return respond({ success:true });
    }

    if (action === 'updateInventoryItem') {
      var d  = JSON.parse(p.data || '{}');
      var sh = getSheet('Inventory');
      var ok = updateRowByKey(sh,'id',d.id||'',{
        itemname:d.itemName, center:d.center, category:d.category,
        quantity:d.quantity, unit:d.unit,
        lastupdated:new Date().toLocaleDateString('en-IN'), status:d.status });
      return respond(ok ? {success:true} : {success:false,error:'Item not found.'});
    }

    if (action === 'deleteInventoryItem') {
      var sh = getSheet('Inventory');
      var ri = findRow(sh, colOf(sh,'id'), p.id||'');
      if (ri < 0) return respond({ success:false, error:'Item not found.' });
      sh.deleteRow(ri); return respond({ success:true });
    }

    return respond({ success:false, error:'Unknown action: ' + action });

  } catch(err) {
    return respond({ success:false, error:err.message });
  }
}

// ─────────────────────────────────────────────────────────────
//  doPost — redirect to doGet
// ─────────────────────────────────────────────────────────────

function doPost(e) {
  try {
    var body  = JSON.parse(e.postData.contents);
    var fakeE = { parameter: body };
    if (body.data && typeof body.data === 'object')
      fakeE.parameter.data = JSON.stringify(body.data);
    return doGet(fakeE);
  } catch(err) {
    return respond({ success:false, error:err.message });
  }
}

// ─────────────────────────────────────────────────────────────
//  setupSheets — Run ONCE after pasting this code
//  Run menu → Run → setupSheets
// ─────────────────────────────────────────────────────────────

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // Create / reset all sheets with correct headers
  for (var name in SHEETS) {
    var sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    // Only write headers if sheet is empty
    if (sh.getLastRow() < 1) {
      var h = SHEETS[name];
      sh.getRange(1,1,1,h.length).setValues([h])
        .setFontWeight('bold')
        .setBackground('#d0112b')
        .setFontColor('#ffffff')
        .setHorizontalAlignment('center');
      sh.setFrozenRows(1);
      sh.autoResizeColumns(1,h.length);
    }
  }

  // ── Seed Roles (5 system roles) ──────────────────────────
  var rs = ss.getSheetByName('Roles');
  if (rs.getLastRow() < 2) {
    rs.getRange(2,1,5,8).setValues([
      ['admin',          'Admin',          'Full access — manage everything.',                 'red',    'true','{"view":true,"edit":true,"update":true,"delete":true,"markAttendance":true,"exportData":true}','all_centers','{}'],
      ['executive',      'Executive',      'View, edit and update ops. Cannot delete.',        'purple', 'true','{"view":true,"edit":true,"update":true,"delete":false,"markAttendance":true,"exportData":true}','all_centers','{}'],
      ['supervisor',     'Supervisor',     'View and edit field reports. No delete/update.',   'blue',   'true','{"view":true,"edit":true,"update":false,"delete":false,"markAttendance":true,"exportData":false}','all_centers','{}'],
      ['field_executive','Field Executive','Read-only access to assigned field reports.',      'green',  'true','{"view":true,"edit":false,"update":false,"delete":false,"markAttendance":true,"exportData":false}','own_center','{}'],
      ['jumbo_loader',   'Jumbo Loader',   'Read-only inventory and assigned tasks.',          'orange', 'true','{"view":true,"edit":false,"update":false,"delete":false,"markAttendance":false,"exportData":false}','own_center','{}'],
    ]);
  }

  // ── Seed Users ───────────────────────────────────────────
  var us = ss.getSheetByName('Users');
  if (us.getLastRow() < 2) {
    us.appendRow(['rohit.kumar214@delhivery.com','Rohit@321','admin','Rohit Singh','+91 98765 43210','true','{}']);
  }

  // ── Seed WorkspaceSettings ───────────────────────────────
  var ws = ss.getSheetByName('WorkspaceSettings');
  if (ws.getLastRow() < 2) {
    ws.getRange(2,1,5,2).setValues([
      ['name',       'Delhivery HR & Operations'],
      ['timezone',   'Asia/Kolkata (IST)'],
      ['dateFormat', 'DD MMM YYYY'],
      ['theme',      'Light'],
      ['formAccess_fe','true'],
      ['formAccess_jl','true'],
    ]);
  }

  // ── Seed AttendanceSettings ──────────────────────────────
  var as = ss.getSheetByName('AttendanceSettings');
  if (as.getLastRow() < 2) {
    as.getRange(2,1,3,2).setValues([
      ['rememberCenters',  'true'],
      ['requireBothMarks', 'true'],
      ['allowAdhoc',       'true'],
    ]);
  }

  SpreadsheetApp.getUi().alert(
    '✅ Setup complete! All ' + Object.keys(SHEETS).length + ' sheets created.\n\n' +
    'Sheets created:\n' + Object.keys(SHEETS).join(', ') + '\n\n' +
    'Next step:\n' +
    'Deploy → New deployment → Web app\n' +
    'Execute as: Me | Access: Anyone\n' +
    'Copy the URL → paste in .env as VITE_GSHEET_API_KEY'
  );
}
