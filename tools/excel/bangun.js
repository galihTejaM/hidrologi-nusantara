const ExcelJS=require('exceljs');const fs=require('fs');const H=require('../../www/js/excel-analisa.js');
const D=JSON.parse(fs.readFileSync(process.argv[2]||(require('../uji/folder').TMP+'/xl/D.json')));const wb=H.build(ExcelJS,D);
wb.xlsx.writeFile(process.argv[3]||(require('../uji/folder').TMP+'/xl/uji.xlsx')).then(()=>console.log('tulis',H.namaBerkas(D)));
