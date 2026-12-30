// Bagian lipat "Sumber dan lisensi" di Tentang aplikasi: pustaka, peta, dan data yang dipakai beserta kalimat sumber yang diminta pemiliknya.
// Butir = [nama, kegunaan (diterjemahkan), kalimat sumber (asli, tidak diterjemahkan), lisensi, alamat]. Pustaka, peta, atau layanan data baru
// wajib ditambah di sini; uji_sumber_lisensi memeriksa kelompok pustaka di www/lib dan alamat layanan di kode. Terjemahan: i18n-sumber.js.
(function(){'use strict';
const PUSTAKA=[
 ['Leaflet','Peta di tab 3 dan peta isian','© 2010–2023 Volodymyr Agafonkin, © 2010–2011 CloudMade','BSD 2-Clause','https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE'],
 ['MapLibre GL JS','Peta DAS 2D/3D','© MapLibre contributors, © Mapbox','BSD 3-Clause','https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt'],
 ['Firebase JavaScript SDK','Akun dan simpanan cloud','© Google LLC','Apache 2.0','https://github.com/firebase/firebase-js-sdk/blob/main/LICENSE'],
 ['SheetJS','Membaca dan menulis berkas Excel','© SheetJS LLC','Apache 2.0','https://sheetjs.com'],
 ['ExcelJS','Excel dengan rumus aktif','© 2014–2019 Guyon Roche','MIT','https://github.com/exceljs/exceljs/blob/master/LICENSE'],
 ['Capacitor','Aplikasi Android','© Drifty Co.','MIT','https://github.com/ionic-team/capacitor/blob/main/LICENSE'],
 ['capacitor-biometric-auth','Masuk dengan sidik jari','© Aparajita Fishman','MIT','https://github.com/aparajita/capacitor-biometric-auth'],
 ['capacitor-social-login','Masuk dengan akun Google','© Capgo','MPL 2.0','https://github.com/Cap-go/capacitor-social-login'],
 ['Plus Jakarta Sans','Huruf halaman muka','© 2020 The Plus Jakarta Sans Project Authors','SIL OFL 1.1','https://github.com/tokotype/PlusJakartaSans']];
const PETA=[
 ['OpenStreetMap','Peta jalan, sungai, dan nama tempat','© OpenStreetMap contributors','ODbL','https://www.openstreetmap.org/copyright'],
 ['OpenTopoMap','Peta topografi','© opentopomap.org, © OpenStreetMap contributors','CC BY-SA 3.0','https://opentopomap.org/about'],
 ['EOxCloudless 2024','Citra satelit, hanya untuk pemakaian nonkomersial','EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2024)','CC BY-NC-SA 4.0','https://cloudless.eox.at/license-non-commercial'],
 ['EOX::Maps','Gambar peta jalan pada peta cetak','Rendering © EOX, data © OpenStreetMap contributors','','https://maps.eox.at'],
 ['Esri World Imagery, World Topographic Map','Citra rinci dan peta topografi','© Esri, Vantor, Earthstar Geographics, HERE, Garmin, USGS, NGA','Ketentuan Esri','https://www.esri.com/en-us/legal/terms/full-master-agreement'],
 ['Sentinel-2 L2A','Citra terbaru dan alur sungai','Contains modified Copernicus Sentinel data','Data terbuka Copernicus','https://registry.opendata.aws/sentinel-2-l2a-cogs/'],
 ['Terrain Tiles','Relief dan elevasi','Mapzen; SRTM and GMTED2010 courtesy of the U.S. Geological Survey; ETOPO1 courtesy of NOAA','','https://registry.opendata.aws/terrain-tiles/'],
 ['Copernicus DEM GLO-30','Elevasi genangan 2D','Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.','','https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM'],
 ['ESA WorldCover 2021','Tutupan lahan','© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium','CC BY 4.0','https://doi.org/10.5281/zenodo.7254221']];
const DATA=[
 ['GPM IMERG V07','Hujan satelit','Huffman et al. (2023), NASA GES DISC','Data terbuka NASA','https://gpm.nasa.gov/data/imerg'],
 ['HYSOGs250m','Kelompok hidrologi tanah','Ross et al. (2018), ORNL DAAC','Domain publik','https://doi.org/10.3334/ORNLDAAC/1566'],
 ['NOAA STOFS-2D-Global','Pasang surut di muara','NOAA Open Data Dissemination','Data terbuka NOAA','https://registry.opendata.aws/noaa-gestofs/'],
 ['TICON-4','Pemeriksaan pasang surut','Hart-Davis et al. (2025), UHSLC','CC BY 4.0',''],
 ['BMKG','Prakiraan cuaca dan musim','Badan Meteorologi, Klimatologi, dan Geofisika','Ketentuan BMKG','https://www.bmkg.go.id/ketentuan-penggunaan'],
 ['Open-Meteo','Prakiraan cuaca per jam','Weather data by Open-Meteo.com','CC BY 4.0','https://open-meteo.com'],
 ['cahyadsn/wilayah','Nama dan letak desa','© 2017–2025 Cahya DSN','MIT','https://github.com/cahyadsn/wilayah']];
const KELOMPOK=[['Pustaka',PUSTAKA],['Peta dan citra',PETA],['Data',DATA]];
function html(){const T=HidroI18n.t,A=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 const butir=([n,g,s,l,u])=>`<li>${u?`<a href="${A(u)}" data-luar="1" class="ablk notr">${A(n)} ↗</a>`:`<b class="notr">${A(n)}</b>`}<span>${T(g)}${l?` · ${T(l)}`:''}</span><small class="notr" lang="en">${A(s)}</small></li>`;
 return `<details class="abr sbl"><summary><span>${T('Sumber dan lisensi')}</span><b>${T('Pustaka, peta, dan data yang dipakai aplikasi ini')}</b></summary>${KELOMPOK.map(([j,b])=>`<h4>${T(j)}</h4><ul>${b.map(butir).join('')}</ul>`).join('')}</details>`}
window.HidroSumber={html,KELOMPOK};
})();
