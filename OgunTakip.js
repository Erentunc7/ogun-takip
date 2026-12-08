// Öğün & Spor Takip — Scriptable
// Kilit ekranı / ana ekran widget'ı + dokununca açılan takip ekranları.
// v2: uygulama ekranları web görünümüyle (taslaktaki tasarım).

// ================== AYARLAR (istediğin gibi düzenleyebilirsin) ==================
const SURUM = "2.3";
const KOD_ADRESI = "https:" + "//raw.githubusercontent.com/Erentunc7/ogun-takip/main/OgunTakip.js";
const RAPOR_KISAYOLU = "Haftalik Rapor PDF"; // PDF için Kısayollar'da oluşturacağın kısayolun adı
const EV_YEMEGI_HAFTALIK = 2;
const GUN_BASLANGIC_SAATI = 4; // gece 04:00'e kadar yediğin önceki güne sayılır
const BOLGELER = ["Göğüs", "Sırt", "Omuz", "Kol"];

const OGUNLER = [
  { id: "kahvalti", ad: "Kahvaltı", kisa: "Kah", secenekler: [
    { k: "S1", ad: "Yulaf kasesi", detay: "75-100 g yulaf, 120 ml badem sütü, 1 tatlı k. fıstık ezmesi, muz veya donmuş böğürtlen" },
    { k: "S2", ad: "Yumurta tabağı", detay: "3-4 yumurta (omlet olabilir), salatalık-domates, 1 çorba k. zeytinyağı, 50 g peynir" },
    { k: "S3", ad: "Serbest kahvaltı", detay: "Çok bozmadan; ne yediğini yaz", yazi: true },
  ]},
  { id: "ogle", ad: "Öğle", kisa: "Öğle", secenekler: null },
  { id: "ara", ad: "Ara öğün", kisa: "Ara", bas: "2026-12-08", secenekler: [
    { k: "R1", ad: "Yoğurt / ayran / kefir", detay: "200 g light veya süzme yoğurt (tarçın olur) ya da 1 bardak ayran/kefir" },
    { k: "R2", ad: "Yumurta / ton balığı", detay: "2 haşlanmış yumurta ya da 1 kutu light ton balığı" },
    { k: "R3", ad: "Whey", detay: "1 ölçek, su veya badem sütüyle" },
    { k: "R4", ad: "Lor / light peynir + sebze", detay: "50-60 g, yanında salatalık, havuç veya biber" },
    { k: "R5", ad: "Meyve + kuruyemiş", detay: "1 elma veya armut + 10-12 badem (en fazla 1 avuç)" },
    { k: "R6", ad: "Serbest ara öğün", detay: "Protein bar, humus + sebze vb.; ne yediğini yaz", yazi: true },
  ]},
  { id: "aksam", ad: "Akşam", kisa: "Akş", secenekler: null },
];
const ANA_SECENEKLER = [
  { k: "KT", ad: "Tavuk pilav (kap)", detay: "75 g pirinç + 200 g tavuk (çiğ)", kap: true },
  { k: "KM", ad: "Makarna kıyma (kap)", detay: "125 g makarna + 150-200 g kıyma (çiğ)", kap: true },
  { k: "TB", ad: "Ton balığı salata", detay: "Light ton balığı + salatalık" },
  { k: "A1", ad: "Ev yemeği", detay: "Çok yağlı olmasın, suyunu yeme" },
  { k: "A3", ad: "Hazır fit yemek", detay: "" },
];
const DIGER = { k: "DIGER", ad: "Diğer (plan dışı)", detay: "Ne yediğini yaz", yazi: true };
const ATLA = { k: "ATLA", ad: "Atladım", detay: "Öğün yapılmadı" };
OGUNLER.forEach(o => { if (!o.secenekler) o.secenekler = ANA_SECENEKLER; });
const GUN_ADLARI = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const GUN_KISA = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

// ================== VERİ ==================
const fm = FileManager.iCloud();
const DOSYA = fm.joinPath(fm.documentsDirectory(), "ogun-takip-veri.json");

async function oku() {
  let v = {};
  if (fm.fileExists(DOSYA)) {
    if (!fm.isFileDownloaded(DOSYA)) await fm.downloadFileFromiCloud(DOSYA);
    try { v = JSON.parse(fm.readString(DOSYA)); } catch (e) { v = {}; }
  }
  v.gunler = v.gunler || {};
  v.spor = v.spor || [];
  v.kardiyo = v.kardiyo || [];
  v.ekstraTurleri = v.ekstraTurleri || [];
  v.plan = v.plan || {};
  v.baslangic = v.baslangic || null; // ilk kullanım günü; öncesi "kaçan" sayılmaz
  return v;
}
function kaydet() { fm.writeString(DOSYA, JSON.stringify(veri)); }

// ================== TARİH ==================
function bugunTarih() {
  const d = new Date();
  d.setHours(d.getHours() - GUN_BASLANGIC_SAATI);
  d.setHours(12, 0, 0, 0);
  return d;
}
function gunEkle(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function anahtar(d) {
  return '' + d.getFullYear() + '-' + (String(d.getMonth() + 1).padStart(2, "0")) + '-' + String(d.getDate()).padStart(2, "0");
}
function tarihten(k) { const [y, m, g] = k.split("-").map(Number); return new Date(y, m - 1, g, 12); }
function gunIdx(d) { return (d.getDay() + 6) % 7; } // 0 = Pazartesi
function haftaBasi(d) { return gunEkle(d, -gunIdx(d)); }
function haftaGunleri(bas) { return [0, 1, 2, 3, 4, 5, 6].map(i => anahtar(gunEkle(bas, i))); }
function uzunTarih(d) { return '' + GUN_ADLARI[gunIdx(d)] + ' ' + d.getDate() + ' ' + AYLAR[d.getMonth()]; }
function haftaEtiketi(bas) {
  const son = gunEkle(bas, 6);
  return bas.getMonth() === son.getMonth()
    ? '' + bas.getDate() + '-' + son.getDate() + ' ' + AYLAR[son.getMonth()]
    : '' + bas.getDate() + ' ' + AYLAR[bas.getMonth()] + ' - ' + son.getDate() + ' ' + AYLAR[son.getMonth()];
}
function saat() { const d = new Date(); return '' + String(d.getHours()).padStart(2, "0") + ':' + String(d.getMinutes()).padStart(2, "0"); }

// ================== HESAPLAR ==================
function tumSecenekler(o) { return [...o.secenekler, DIGER, ATLA]; }
function secenekBul(o, k) { return tumSecenekler(o).find(s => s.k === k); }
function durum(kayit) {
  if (!kayit) return "bos";
  if (kayit.k === "ATLA") return "atla";
  if (kayit.k === "DIGER") return "diger";
  return "tamam";
}
function ofisGunuMu(d) {
  const p = veri.plan[anahtar(haftaBasi(d))];
  return !!(p && p.ofis && p.ofis.includes(gunIdx(d)));
}
// Sonradan eklenen öğün (bas tarihi olan) o tarihten önceki günlerde sayılmaz.
function gunOgunleri(k) { return OGUNLER.filter(o => !o.bas || k >= o.bas); }
function gunOzeti(k) {
  const g = veri.gunler[k] || {};
  return gunOgunleri(k).filter(o => durum(g[o.id]) === "tamam").length;
}
function sporHafta(bas) {
  const gunler = haftaGunleri(bas);
  const kayit = veri.spor.filter(s => gunler.includes(s.d));
  const kardiyo = veri.kardiyo.filter(s => gunler.includes(s.d));
  return { kayit, kardiyo };
}
function haftaHesap(bas) {
  const gunler = haftaGunleri(bas);
  const bugunK = anahtar(bugunTarih());
  const s = { ogunTamam: 0, ogunToplam: 0, kah: { S1: 0, S2: 0, S3: 0 }, ogle: 0, ara: 0, aksam: 0, kahTop: 0, gunSay: 0, araGun: 0,
    ev: 0, kap: 0, fit: 0, kacanOgun: [], s3Notlar: [], araNotlar: [], digerNotlar: [] };
  gunler.forEach((k, i) => {
    if (veri.baslangic && k < veri.baslangic) return;
    const og = gunOgunleri(k);
    if (k <= bugunK) {
      s.ogunToplam += og.length; s.gunSay++;
      if (og.some(o => o.id === "ara")) s.araGun++;
    }
    const g = veri.gunler[k] || {};
    const gecti = k < bugunK;
    og.forEach(o => {
      const kayit = g[o.id];
      const dr = durum(kayit);
      if (dr === "tamam") {
        s.ogunTamam++;
        if (o.id === "kahvalti") { s.kahTop++; s.kah[kayit.k] = (s.kah[kayit.k] || 0) + 1; }
        else { s[o.id]++; }
        if (kayit.k === "A1") s.ev++;
        if (kayit.k === "A3") s.fit++;
        if (kayit.k === "KT" || kayit.k === "KM") s.kap++;
        if (kayit.k === "S3" && kayit.not) s.s3Notlar.push('' + GUN_ADLARI[i] + ': ' + kayit.not);
        if (o.id === "ara" && kayit.not) s.araNotlar.push('' + GUN_ADLARI[i] + ': ' + kayit.not);
      } else if (dr === "diger") {
        s.kacanOgun.push('' + GUN_ADLARI[i] + ' ' + o.ad.toLowerCase() + ' (plan dışı' + (kayit.not ? ": " + kayit.not : "") + ')');
      } else if (dr === "atla" || (dr === "bos" && gecti)) {
        s.kacanOgun.push('' + GUN_ADLARI[i] + ' ' + o.ad.toLowerCase() + (dr === "atla" ? " (atlandı)" : ""));
      }
    });
  });
  const sp = sporHafta(bas);
  s.bolgeYapilan = BOLGELER.filter(b => sp.kayit.some(x => x.ad === b));
  s.bolgeKacan = BOLGELER.filter(b => !s.bolgeYapilan.includes(b));
  s.ekstralar = [...new Set(sp.kayit.filter(x => !BOLGELER.includes(x.ad)).map(x => x.ad))];
  s.kardiyo = sp.kardiyo.reduce((t, x) => t + x.dk, 0);
  s.bitti = anahtar(gunEkle(bas, 6)) < bugunK;
  return s;
}

// ================== WIDGET ==================
function sembol(ad, boyut) {
  const s = SFSymbol.named(ad);
  s.applyFont(Font.systemFont(boyut));
  return s.image;
}
function widgetYap() {
  const fam = config.widgetFamily;
  const d = bugunTarih();
  const g = veri.gunler[anahtar(d)] || {};
  const ogn = gunOgunleri(anahtar(d));
  const tamam = ogn.filter(o => g[o.id]).length;
  const top = ogn.length;
  const sp = haftaHesap(haftaBasi(d)).bolgeYapilan.length;
  const sira = ogn.find(o => !g[o.id]);
  const w = new ListWidget();
  w.url = "scriptable:" + "///run?scriptName=" + encodeURIComponent(Script.name());
  w.refreshAfterDate = new Date(Date.now() + 600000);
  const simge = o => {
    const dr = durum(g[o.id]);
    return dr === "tamam" ? "checkmark.circle.fill" : dr === "diger" ? "exclamationmark.circle.fill" : dr === "atla" ? "xmark.circle" : "circle";
  };

  if (fam === "accessoryInline") {
    w.addText('Öğün ' + tamam + '/' + top + ' · Spor ' + sp + '/4');
    return w;
  }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    w.addSpacer();
    const t1 = w.addText('' + tamam + '/' + top); t1.font = Font.boldSystemFont(18); t1.centerAlignText();
    const t2 = w.addText("öğün"); t2.font = Font.systemFont(10); t2.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (fam === "accessoryRectangular") {
    const t = w.addText('Öğünler' + (ofisGunuMu(d) ? " · Ofis günü" : ""));
    t.font = Font.boldSystemFont(13);
    w.addSpacer(3);
    const st = w.addStack(); st.centerAlignContent();
    const kb = top > 3 ? 11 : 12;
    ogn.forEach((o, i) => {
      const img = st.addImage(sembol(simge(o), kb)); img.imageSize = new Size(kb, kb);
      st.addSpacer(2);
      const tt = st.addText(o.kisa); tt.font = Font.systemFont(kb);
      if (i < ogn.length - 1) st.addSpacer(top > 3 ? 5 : 7);
    });
    w.addSpacer(3);
    const alt = w.addText('Spor ' + sp + '/4 · ' + (sira ? "Sırada: " + sira.ad : "Öğünler tamam"));
    alt.font = Font.systemFont(11); alt.lineLimit = 1;
    return w;
  }
  // Ana ekran (küçük / orta)
  w.backgroundColor = new Color("#0f1115");
  const b = w.addText('Bugün · ' + tamam + '/' + top + ' öğün'); b.font = Font.boldSystemFont(15); b.textColor = Color.white();
  w.addSpacer(top > 3 ? 4 : 6);
  ogn.forEach(o => {
    const st = w.addStack(); st.centerAlignContent();
    const img = st.addImage(sembol(simge(o), 14)); img.imageSize = new Size(14, 14);
    img.tintColor = g[o.id] ? new Color("#4C9AFF") : Color.gray();
    st.addSpacer(6);
    const s = g[o.id] ? secenekBul(o, g[o.id].k) : null;
    const tt = st.addText(fam === "small" ? o.ad : '' + o.ad + (s ? " · " + s.ad : ""));
    tt.font = Font.systemFont(13); tt.textColor = Color.white(); tt.lineLimit = 1;
    w.addSpacer(top > 3 ? 3 : 4);
  });
  w.addSpacer();
  const alt = w.addText('Spor bu hafta ' + sp + '/4'); alt.font = Font.systemFont(12); alt.textColor = Color.gray();
  return w;
}

function haftaListesi() {
  const tarihler = [...Object.keys(veri.gunler), ...veri.spor.map(s => s.d), ...veri.kardiyo.map(s => s.d)];
  const buHafta = haftaBasi(bugunTarih());
  const ilk = tarihler.length ? haftaBasi(tarihten(tarihler.sort()[0])) : buHafta;
  const liste = [];
  for (let b = buHafta; anahtar(b) >= anahtar(ilk) && liste.length < 52; b = gunEkle(b, -7)) liste.push(b);
  return liste;
}
function esc(t) { return String(t).replace(/&/g, "&" + "amp;").replace(/«/g, "&" + "laquo;").replace(/»/g, "&" + "raquo;").replace(/</g, "&" + "lt;").replace(/>/g, "&" + "gt;"); }
// Rapor şablonunda « ve » işaretleri HTML etiketidir; sonda < ve > yapılır.
function etiket(t) { return t.replace(/«/g, "<").replace(/»/g, ">"); }
function raporHTML(bas) {
  const h = haftaHesap(bas);
  const li = arr => arr.length ? arr.map(x => '«li»' + esc(x) + '«/li»').join("") : "«li class='yok'»Yok«/li»";
  const kahDetay = Object.entries(h.kah).filter(([, n]) => n).map(([k, n]) => '' + k + ' ×' + n).join(", ");
  const tamOgun = [
    'Kahvaltı ' + h.kahTop + '/' + h.gunSay + (kahDetay ? (' (' + kahDetay + ')') : ""), 'Öğle ' + h.ogle + '/' + h.gunSay,
    ...(h.araGun ? ['Ara öğün ' + h.ara + '/' + h.araGun] : []), 'Akşam ' + h.aksam + '/' + h.gunSay,
    'Ev yemeği ' + h.ev + '/' + EV_YEMEGI_HAFTALIK, ...(h.fit ? ['Hazır fit yemek ×' + h.fit] : []),
  ];
  const tamAnt = [
    ...(h.bolgeYapilan.length ? [h.bolgeYapilan.join(", ")] : []),
    ...(h.ekstralar.length ? ['Ekstra: ' + h.ekstralar.join(", ")] : []),
    'Kardiyo toplam ' + h.kardiyo + ' dk',
  ];
  const kacAnt = h.bolgeKacan.map(b => h.bitti ? b : '' + b + ' (henüz)');
  return etiket('«!doctype html»«html lang="tr"»«head»«meta charset="utf-8"»«meta name="viewport" content="width=device-width,initial-scale=1"»\n«style»\nbody{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#14161a;margin:28px;font-size:14px}\n.ad{font-size:18px;font-weight:700;margin-bottom:6px}\n.ust{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#5b616d;font-weight:600}\nh1{font-size:22px;margin:6px 0 18px}\n.k{border-radius:12px;padding:14px 16px;margin-bottom:14px}\n.t{background:#f3f5f8}.x{background:#fff4e2}\nh2{font-size:15px;margin:0 0 6px}h3{font-size:11px;letter-spacing:.08em;color:#5b616d;margin:10px 0 2px}\nul{margin:0;padding-left:18px;line-height:1.6}.yok{color:#5b616d;list-style:none;margin-left:-18px}\n«/style»«/head»«body»\n«div class="ad"»' + esc(raporAdi(bas)) + '«/div»«div class="ust"»Haftalık rapor«/div»\n«h1»Öğünler ' + h.ogunTamam + '/' + h.ogunToplam + ' · Antrenman ' + h.bolgeYapilan.length + '/4«/h1»\n«div class="k t"»«h2»Tamamlananlar«/h2»«h3»ÖĞÜNLER«/h3»«ul»' + li(tamOgun) + '«/ul»«h3»ANTRENMAN«/h3»«ul»' + li(tamAnt) + '«/ul»«/div»\n«div class="k x"»«h2»Kaçanlar«/h2»«h3»ÖĞÜNLER«/h3»«ul»' + li(h.kacanOgun) + '«/ul»«h3»ANTRENMAN«/h3»«ul»' + li(kacAnt) + '«/ul»«/div»\n«h3»S3 NOTLARI«/h3»«ul»' + li(h.s3Notlar) + '«/ul»\n' + (h.araNotlar.length ? '«h3»ARA ÖĞÜN NOTLARI«/h3»«ul»' + li(h.araNotlar) + '«/ul»\n' : '') + '«/body»«/html»');
}
function raporAdi(bas) { return (veri.ad ? veri.ad + ' ' : '') + haftaEtiketi(bas) + ' ' + bas.getFullYear(); }
function pdfPaylas(bas) {
  Pasteboard.copyString(raporHTML(bas));
  Safari.open("shortcuts:" + "//run-shortcut?name=" + encodeURIComponent(RAPOR_KISAYOLU) + "&input=text&text=" + encodeURIComponent(raporAdi(bas)));
}


// ================== UYGULAMA (web görünümü) ==================
const SAYFA = "<!DOCTYPE html>\n<html lang=\"tr\"><head><meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover\">\n<style>\n*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}\nbody{background:#0f1115;color:#f2f3f5;font:15px/1.4 -apple-system,system-ui,sans-serif;padding:calc(env(safe-area-inset-top) + 18px) 16px calc(env(safe-area-inset-bottom) + 90px)}\nh1{font-size:28px;font-weight:700;letter-spacing:-.01em}\n.alt{color:#a9aebb;font-size:13px;margin:2px 0 14px}\n.lbl{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:#8d93a0;font-weight:600;margin:18px 2px 8px}\n.kart{display:flex;align-items:center;gap:12px;width:100%;background:#1c1f26;border:0;border-radius:14px;padding:13px 14px;color:inherit;font:inherit;text-align:left;margin-bottom:9px}\nbutton{cursor:pointer;font:inherit;color:inherit}\n.f{flex:1;min-width:0}.t{font-size:16px;font-weight:600}.s{font-size:12.5px;color:#a9aebb;margin-top:2px;overflow-wrap:anywhere}\n.ok{color:#4C9AFF}\n.satir{display:flex;justify-content:space-between;padding:7px 0;font-size:14px}.satir b{font-weight:700}\n.kol{flex-direction:column;align-items:stretch;gap:0;padding:8px 14px}\n.hap{background:#17263d;color:#4C9AFF;border:0;border-radius:999px;padding:5px 11px;font-size:12px;font-weight:600;margin-top:8px}\n.hap.dolu{background:#26292f;color:#f2f3f5}\n.ana{display:flex;align-items:center;gap:12px;background:none;border:0;padding:0;width:100%;text-align:left}\n.kesik{justify-content:center;background:none;border:1.5px dashed #3a3f4a;color:#4C9AFF;font-weight:600}\n.kod{font-size:11px;font-weight:700;color:#4C9AFF;background:#17263d;border-radius:6px;padding:3px 6px;min-width:30px;text-align:center;flex:none}\n.etk{font-size:11px;color:#f5b54a;font-weight:600;white-space:nowrap}\n.gunler{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-bottom:8px}\n.gunler button,.iki button{background:#1c1f26;border:0;border-radius:11px;padding:11px 0;font-weight:600}\n.iki{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}\n.sec{background:#4C9AFF!important;color:#0f1115!important}\nnav{position:fixed;left:0;right:0;bottom:0;display:grid;grid-template-columns:repeat(4,1fr);background:#14161b;border-top:1px solid #2a2d34;padding:8px 6px calc(env(safe-area-inset-bottom) + 8px)}\nnav button{background:none;border:0;color:#8d93a0;font-size:12px;font-weight:600;padding:6px 0;display:flex;flex-direction:column;align-items:center;gap:3px}\nnav button.aktif{color:#4C9AFF}\n#perde{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;align-items:flex-end;z-index:9}\n#perde.acik{display:flex}\n#sheet{width:100%;max-height:88vh;overflow:auto;background:#16181d;border-radius:20px 20px 0 0;padding:18px 16px calc(env(safe-area-inset-bottom) + 16px)}\n#sheet h2{font-size:19px;margin-bottom:4px}\n#sheet .kart{background:#22252d}\n.yikici{color:#ff8a7a}\ntextarea,input{width:100%;background:#0f1115;border:1px solid #3a3f4a;border-radius:12px;color:#f2f3f5;font:16px -apple-system,sans-serif;padding:11px;margin:10px 0}\ntextarea{height:110px;resize:none}\n.btnler{display:flex;gap:8px;margin-top:6px}.btnler button{flex:1;height:46px;border:0;border-radius:12px;font-weight:700;background:#2a2d34}\n.btnler .mavi{background:#4C9AFF;color:#0f1115}\n#rapor{width:100%;height:60vh;border:0;border-radius:14px;background:#fff;margin:10px 0}\n</style></head><body>\n<main id=\"icerik\"></main>\n<nav>\n<button id=\"t-bugun\" onclick=\"sekmeSec('bugun')\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M4 12l5 5L20 6\"/></svg>Bugün</button>\n<button id=\"t-spor\" onclick=\"sekmeSec('spor')\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12\"/></svg>Spor</button>\n<button id=\"t-ozet\" onclick=\"sekmeSec('ozet')\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M5 20V10M12 20V4M19 20v-7\"/></svg>Özet</button>\n<button id=\"t-plan\" onclick=\"sekmeSec('plan')\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><rect x=\"4\" y=\"5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M4 10h16M9 3v4M15 3v4\"/></svg>Plan</button>\n</nav>\n<div id=\"perde\" onclick=\"if(event.target===this)kapat()\"><div id=\"sheet\"></div></div>\n<script>\nvar veri = /*__VERI__*/null;\n/*__SABIT__*/\n/*__ORTAK__*/\nvar sekme = 'bugun';\nfunction $(id) { return document.getElementById(id); }\nfunction kaydet() { location.href = 'ogun://kaydet/' + Date.now(); }\nvar IK = {\n  tamam: '<svg width=\"22\" height=\"22\" viewBox=\"0 0 20 20\"><circle cx=\"10\" cy=\"10\" r=\"9\" fill=\"#4C9AFF\"/><path d=\"M6 10.5l2.6 2.6L14 7.6\" stroke=\"#0f1115\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>',\n  bos: '<svg width=\"22\" height=\"22\" viewBox=\"0 0 20 20\"><circle cx=\"10\" cy=\"10\" r=\"8.5\" fill=\"none\" stroke=\"#8d93a0\" stroke-width=\"1.6\"/></svg>',\n  diger: '<svg width=\"22\" height=\"22\" viewBox=\"0 0 20 20\"><circle cx=\"10\" cy=\"10\" r=\"9\" fill=\"#f5a524\"/><path d=\"M10 5.5v5.5M10 14v.5\" stroke=\"#0f1115\" stroke-width=\"2.2\" stroke-linecap=\"round\"/></svg>',\n  atla: '<svg width=\"22\" height=\"22\" viewBox=\"0 0 20 20\"><circle cx=\"10\" cy=\"10\" r=\"8.5\" fill=\"none\" stroke=\"#8d93a0\" stroke-width=\"1.6\"/><path d=\"M6.5 10h7\" stroke=\"#8d93a0\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>'\n};\nvar OK = '<svg width=\"14\" height=\"14\" viewBox=\"0 0 20 20\" style=\"flex:none\"><path d=\"M8 5l5 5-5 5\" stroke=\"#8d93a0\" stroke-width=\"2\" fill=\"none\" stroke-linecap=\"round\"/></svg>';\nfunction q(s) { return \"'\" + String(s).replace(/\\\\/g, '').replace(/'/g, '') + \"'\"; }\n\nfunction sekmeSec(s) { sekme = s; ciz(); window.scrollTo(0, 0); }\nfunction ciz() {\n  var h = sekme === 'bugun' ? bugunHTML() : sekme === 'spor' ? sporHTML() : sekme === 'ozet' ? ozetHTML() : planHTML();\n  $('icerik').innerHTML = h;\n  ['bugun', 'spor', 'ozet', 'plan'].forEach(function (x) { $('t-' + x).className = x === sekme ? 'aktif' : ''; });\n}\nfunction sheet(h) { $('sheet').innerHTML = h; $('perde').className = 'acik'; }\nfunction kapat() { $('perde').className = ''; }\nfunction vazgec() { return '<button class=\"kart\" style=\"justify-content:center;font-weight:600\" onclick=\"kapat()\">Vazgeç</button>'; }\n\n// ---------- Bugün ----------\nfunction ogunAlt(o, kayit) {\n  if (!kayit) return 'Seçmek için dokun';\n  var s = secenekBul(o, kayit.k);\n  var ad = s ? s.ad : kayit.k;\n  var bas = (o.id === 'kahvalti' && s && kayit.k.charAt(0) === 'S') ? kayit.k + ' · ' : '';\n  return esc(bas + ad + (kayit.not ? ': ' + kayit.not : '') + ' · ' + kayit.t);\n}\nfunction bugunHTML() {\n  var d = bugunTarih(), k = anahtar(d), g = veri.gunler[k] || {};\n  var h = '<h1>Bugün</h1><div class=\"alt\">' + uzunTarih(d) + (ofisGunuMu(d) ? ' · Ofis günü' : '') + '</div>';\n  gunOgunleri(k).forEach(function (o) {\n    h += '<button class=\"kart\" onclick=\"ogunAc(' + q(o.id) + ',' + q(k) + ')\">' + IK[durum(g[o.id])] +\n      '<div class=\"f\"><div class=\"t\">' + o.ad + '</div><div class=\"s\">' + ogunAlt(o, g[o.id]) + '</div></div>' + OK + '</button>';\n  });\n  var hh = haftaHesap(haftaBasi(d));\n  var tam = haftaGunleri(haftaBasi(d)).filter(function (x) { return gunOzeti(x) === gunOgunleri(x).length; }).length;\n  h += '<div class=\"lbl\">Bu hafta</div><div class=\"kart kol\">' +\n    '<div class=\"satir\"><span>Tam gün</span><b>' + tam + '</b></div>' +\n    '<div class=\"satir\"><span>Ev yemeği</span><b>' + hh.ev + ' / ' + EV_YEMEGI_HAFTALIK + '</b></div>' +\n    '<div class=\"satir\"><span>Hazırlık kapları</span><b>' + hh.kap + ' yendi</b></div>' +\n    '<div class=\"satir\"><span>Spor</span><b>' + hh.bolgeYapilan.length + ' / 4</b></div></div>';\n  h += '<div class=\"lbl\">Geçmiş</div>';\n  for (var i = 1; i <= 7; i++) {\n    var gd = gunEkle(d, -i), gk = anahtar(gd), gg = veri.gunler[gk] || {};\n    var oz = gunOgunleri(gk).map(function (o) { var x = gg[o.id]; if (!x) return '–'; var s = secenekBul(o, x.k); return s ? s.ad : x.k; }).join(' · ');\n    h += '<button class=\"kart\" onclick=\"gunAc(' + q(gk) + ')\"><div class=\"f\"><div class=\"t\" style=\"font-size:14.5px\">' + uzunTarih(gd) +\n      '</div><div class=\"s\">' + esc(oz) + '</div></div><b>' + gunOzeti(gk) + '/' + gunOgunleri(gk).length + '</b></button>';\n  }\n  return h;\n}\nfunction ogunBul(id) { return OGUNLER.filter(function (o) { return o.id === id; })[0]; }\nfunction gunAc(k) {\n  var h = '<h2>' + uzunTarih(tarihten(k)) + '</h2><div class=\"alt\">Hangi öğünü düzenleyeceksin?</div>';\n  gunOgunleri(k).forEach(function (o) { h += '<button class=\"kart\" onclick=\"ogunAc(' + q(o.id) + ',' + q(k) + ')\"><div class=\"f t\">' + o.ad + '</div>' + OK + '</button>'; });\n  sheet(h + vazgec());\n}\nfunction ogunAc(id, k) {\n  var o = ogunBul(id), d = tarihten(k), ofis = ofisGunuMu(d);\n  var liste = tumSecenekler(o);\n  if (id === 'kahvalti' && !ofis) liste = [liste[1], liste[0]].concat(liste.slice(2));\n  var ev = haftaHesap(haftaBasi(d)).ev;\n  var h = '<h2>' + o.ad + ' · ' + uzunTarih(d) + '</h2><div class=\"alt\">' + (id === 'kahvalti' && ofis ? 'Bugün ofis günü (S1)' : 'Ne yedin?') + '</div>';\n  liste.forEach(function (s) {\n    var kod = s.k === 'DIGER' ? '+' : s.k === 'ATLA' ? '–' : s.k === 'KT' || s.k === 'KM' ? 'Kap' : s.k;\n    var etk = s.k === 'A1' ? '<span class=\"etk\">' + ev + '/' + EV_YEMEGI_HAFTALIK + ' hafta</span>' : '';\n    h += '<button class=\"kart\" onclick=\"ogunSecildi(' + q(id) + ',' + q(k) + ',' + q(s.k) + ')\"><span class=\"kod\">' + kod + '</span>' +\n      '<div class=\"f\"><div class=\"t\" style=\"font-size:15px\">' + s.ad + '</div>' + (s.detay ? '<div class=\"s\">' + s.detay + '</div>' : '') + '</div>' + etk + '</button>';\n  });\n  if ((veri.gunler[k] || {})[id]) h += '<button class=\"kart yikici\" style=\"justify-content:center;font-weight:600\" onclick=\"ogunKaldir(' + q(id) + ',' + q(k) + ')\">İşareti kaldır</button>';\n  sheet(h + vazgec());\n}\nfunction ogunSecildi(id, k, kod) {\n  var o = ogunBul(id), s = secenekBul(o, kod);\n  if (s.yazi) {\n    var mevcut = (veri.gunler[k] || {})[id];\n    sheet('<h2>' + (kod === 'S3' ? 'S3 · Ne yedin?' : id === 'ara' ? 'Ara öğün · Ne yedin?' : 'Ne yedin?') + '</h2>' +\n      '<textarea id=\"not\" placeholder=\"ör. 2 yumurta, 1 dilim ekmek, peynir\">' + esc(mevcut && mevcut.not ? mevcut.not : '') + '</textarea>' +\n      '<div class=\"btnler\"><button onclick=\"kapat()\">Vazgeç</button><button class=\"mavi\" onclick=\"ogunYaz(' + q(id) + ',' + q(k) + ',' + q(kod) + ',$(\\'not\\').value)\">Kaydet</button></div>');\n    setTimeout(function () { $('not').focus(); }, 50);\n    return;\n  }\n  ogunYaz(id, k, kod, null);\n}\nfunction ogunYaz(id, k, kod, not) {\n  veri.gunler[k] = veri.gunler[k] || {};\n  var x = { k: kod, t: saat() };\n  if (not !== null) x.not = String(not).trim();\n  veri.gunler[k][id] = x;\n  kaydet(); kapat(); ciz();\n}\nfunction ogunKaldir(id, k) { if (veri.gunler[k]) delete veri.gunler[k][id]; kaydet(); kapat(); ciz(); }\n\n// ---------- Spor ----------\nfunction sporAd(tip, i) { return tip === 'b' ? BOLGELER[i] : veri.ekstraTurleri[i]; }\nfunction sporBilgi(ad) {\n  var gunler = haftaGunleri(haftaBasi(bugunTarih()));\n  var kay = veri.spor.filter(function (s) { return s.ad === ad && gunler.indexOf(s.d) >= 0; });\n  var dk = veri.kardiyo.filter(function (s) { return s.ad === ad && gunler.indexOf(s.d) >= 0; }).reduce(function (t, x) { return t + x.dk; }, 0);\n  return { kay: kay, dk: dk, gunler: gunler };\n}\nfunction sporKart(tip, i) {\n  var ad = sporAd(tip, i), b = sporBilgi(ad);\n  var alt = b.kay.length ? b.kay.map(function (x) { return GUN_KISA[gunIdx(tarihten(x.d))]; }).join(', ') + ' · tamamlandı' : 'Bu hafta henüz yapılmadı';\n  return '<div class=\"kart\" style=\"align-items:flex-start\"><div class=\"f\"><button class=\"ana\" onclick=\"sporAc(' + q(tip) + ',' + i + ')\">' + IK[b.kay.length ? 'tamam' : 'bos'] +\n    '<div class=\"f\"><div class=\"t\">' + esc(ad) + '</div><div class=\"s\">' + alt + '</div></div></button>' +\n    '<div style=\"padding-left:34px\"><button class=\"hap' + (b.dk ? ' dolu' : '') + '\" onclick=\"kardiyoAc(' + q(tip) + ',' + i + ')\">' + (b.dk ? 'Kardiyo · ' + b.dk + ' dk' : '+ kardiyo') + '</button></div></div></div>';\n}\nfunction sporHTML() {\n  var bas = haftaBasi(bugunTarih()), hh = haftaHesap(bas);\n  var h = '<h1>Spor</h1><div class=\"alt\">Bu hafta · ' + haftaEtiketi(bas) + ' · ' + hh.bolgeYapilan.length + '/4' + (hh.kardiyo ? ' · kardiyo ' + hh.kardiyo + ' dk' : '') + '</div>';\n  BOLGELER.forEach(function (x, i) { h += sporKart('b', i); });\n  h += '<div class=\"lbl\">Ekstra</div>';\n  veri.ekstraTurleri.forEach(function (x, i) { h += sporKart('e', i); });\n  return h + '<button class=\"kart kesik\" onclick=\"ekstraEkle()\">+ Ekstra ekle</button>';\n}\nfunction sporAc(tip, i) {\n  var ad = sporAd(tip, i), b = sporBilgi(ad);\n  var h = '<h2>' + esc(ad) + '</h2><div class=\"alt\">' + (b.kay.length ? 'Bu hafta tamamlandı' : 'Bu hafta henüz yapılmadı') + '</div>' +\n    '<button class=\"kart\" onclick=\"sporIslem(' + q(tip) + ',' + i + ',' + q('ekle') + ')\">' + IK.tamam + '<div class=\"f t\">Bugün yaptım</div></button>';\n  if (b.kay.length) h += '<button class=\"kart yikici\" onclick=\"sporIslem(' + q(tip) + ',' + i + ',' + q('kaldir') + ')\">Bu haftaki işareti kaldır</button>';\n  if (b.dk) h += '<button class=\"kart yikici\" onclick=\"sporIslem(' + q(tip) + ',' + i + ',' + q('kardiyo') + ')\">Bu haftaki kardiyoyu sıfırla</button>';\n  if (tip === 'e') h += '<button class=\"kart yikici\" onclick=\"sporIslem(' + q(tip) + ',' + i + ',' + q('sil') + ')\">Listeden çıkar</button>';\n  sheet(h + vazgec());\n}\nfunction sporIslem(tip, i, is) {\n  var ad = sporAd(tip, i), b = sporBilgi(ad), bk = anahtar(bugunTarih());\n  if (is === 'ekle' && !veri.spor.some(function (s) { return s.ad === ad && s.d === bk; })) veri.spor.push({ d: bk, ad: ad });\n  if (is === 'kaldir') veri.spor = veri.spor.filter(function (s) { return !(s.ad === ad && b.gunler.indexOf(s.d) >= 0); });\n  if (is === 'kardiyo') veri.kardiyo = veri.kardiyo.filter(function (s) { return !(s.ad === ad && b.gunler.indexOf(s.d) >= 0); });\n  if (is === 'sil') veri.ekstraTurleri.splice(i, 1);\n  kaydet(); kapat(); ciz();\n}\nfunction kardiyoAc(tip, i) {\n  sheet('<h2>' + esc(sporAd(tip, i)) + ' · kardiyo</h2><div class=\"alt\">Kaç dakika kardiyo yaptın?</div>' +\n    '<input id=\"dk\" type=\"number\" inputmode=\"numeric\" placeholder=\"dakika\">' +\n    '<div class=\"btnler\"><button onclick=\"kapat()\">Vazgeç</button><button class=\"mavi\" onclick=\"kardiyoYaz(' + q(tip) + ',' + i + ')\">Kaydet</button></div>');\n  setTimeout(function () { $('dk').focus(); }, 50);\n}\nfunction kardiyoYaz(tip, i) {\n  var n = parseInt($('dk').value, 10);\n  if (n > 0) { veri.kardiyo.push({ d: anahtar(bugunTarih()), ad: sporAd(tip, i), dk: n }); kaydet(); }\n  kapat(); ciz();\n}\nfunction ekstraEkle() {\n  sheet('<h2>Ekstra aktivite</h2><input id=\"ek\" placeholder=\"ör. Tenis, Yürüyüş, Bacak\">' +\n    '<div class=\"btnler\"><button onclick=\"kapat()\">Vazgeç</button><button class=\"mavi\" onclick=\"ekstraYaz()\">Ekle</button></div>');\n  setTimeout(function () { $('ek').focus(); }, 50);\n}\nfunction ekstraYaz() {\n  var ad = $('ek').value.trim();\n  if (ad && veri.ekstraTurleri.indexOf(ad) < 0 && BOLGELER.indexOf(ad) < 0) { veri.ekstraTurleri.push(ad); kaydet(); }\n  kapat(); ciz();\n}\n\n// ---------- Özet ----------\nfunction ozetHTML() {\n  var h = '<h1>Özet</h1><div class=\"alt\">Haftalar · rapor ve PDF için dokun</div>';\n  haftaListesi().forEach(function (bas, i) {\n    var hh = haftaHesap(bas);\n    var kac = hh.kacanOgun.length ? 'Kaçan öğün: ' + hh.kacanOgun.length : 'Kaçan öğün yok';\n    if (hh.bolgeKacan.length) kac += (hh.bitti ? ' · Kaçan: ' : ' · Henüz: ') + hh.bolgeKacan.join(', ');\n    h += '<button class=\"kart\"' + (i === 0 ? ' style=\"outline:2px solid #4C9AFF\"' : '') + ' onclick=\"raporAc(' + q(anahtar(bas)) + ')\"><div class=\"f\">' +\n      '<div style=\"display:flex;justify-content:space-between\"><span class=\"t\" style=\"font-size:15px\">' + haftaEtiketi(bas) + '</span><span class=\"s\">' + (i === 0 && !hh.bitti ? 'devam ediyor' : '') + '</span></div>' +\n      '<div style=\"display:flex;gap:16px;font-size:13.5px;margin-top:4px\"><span>Öğün <b>' + hh.ogunTamam + '/' + hh.ogunToplam + '</b></span><span>Spor <b>' + hh.bolgeYapilan.length + '/4</b></span>' +\n      (hh.ev > EV_YEMEGI_HAFTALIK ? '<span class=\"etk\">Ev yemeği ' + hh.ev + '/' + EV_YEMEGI_HAFTALIK + '</span>' : '') + '</div>' +\n      '<div class=\"s\">' + esc(kac) + '</div></div>' + OK + '</button>';\n  });\n  return h;\n}\nfunction raporAc(k) {\n  sheet('<h2>Haftalık rapor</h2><div class=\"alt\">' + haftaEtiketi(tarihten(k)) + '</div><iframe id=\"rapor\"></iframe>' +\n    '<div class=\"btnler\"><button onclick=\"kapat()\">Kapat</button><button class=\"mavi\" onclick=\"location.href=' + q('ogun://pdf/') + '+' + q(k) + '\">PDF olarak paylaş</button></div>');\n  $('rapor').srcdoc = raporHTML(tarihten(k));\n}\n\n// ---------- Plan ----------\nfunction planHTML() {\n  var bu = haftaBasi(bugunTarih());\n  var h = '<h1>Plan</h1><div class=\"alt\">Ofis günlerini seç, yapılacaklar çıksın</div>';\n  [[bu, 'Bu hafta'], [gunEkle(bu, 7), 'Gelecek hafta']].forEach(function (w) {\n    var bas = w[0], bk = anahtar(bas), p = veri.plan[bk] || { ofis: [], menu: 'KT' };\n    h += '<div class=\"lbl\">' + w[1] + ' · ' + haftaEtiketi(bas) + '</div><div class=\"gunler\">';\n    GUN_KISA.slice(0, 5).forEach(function (g, i) {\n      h += '<button class=\"' + (p.ofis.indexOf(i) >= 0 ? 'sec' : '') + '\" onclick=\"planGun(' + q(bk) + ',' + i + ')\">' + g + '</button>';\n    });\n    h += '</div><div class=\"iki\">';\n    [['KT', 'Tavuk pilav'], ['KM', 'Makarna kıyma']].forEach(function (m) {\n      h += '<button class=\"' + (p.menu === m[0] ? 'sec' : '') + '\" onclick=\"planMenu(' + q(bk) + ',' + q(m[0]) + ')\">' + m[1] + '</button>';\n    });\n    h += '</div>';\n    var menuAd = p.menu === 'KM' ? 'Makarna kıyma' : 'Tavuk pilav';\n    p.ofis.forEach(function (i) {\n      var od = gunEkle(bas, i);\n      [[gunEkle(od, -2), 'Malzemeleri hocaya götür', menuAd + ' × 3 kap (' + GUN_ADLARI[i] + ' ofis)'],\n       [gunEkle(od, -1), 'Yulafı hazırla (akşam)', GUN_ADLARI[i] + ' sabahı için S1']].forEach(function (t) {\n        h += '<div class=\"kart\" style=\"align-items:flex-start\"><span class=\"kod\">' + GUN_KISA[gunIdx(t[0])] + ' ' + t[0].getDate() + '</span><div class=\"f\"><div class=\"t\" style=\"font-size:14.5px\">' + t[1] + '</div><div class=\"s\">' + t[2] + '</div></div></div>';\n      });\n    });\n  });\n  h += '<div class=\"lbl\">Raporda görünecek ad</div><input id=\"adk\" value=\"' + esc(veri.ad || '') + '\" placeholder=\"ör. Adın Soyadın\" onchange=\"adKaydet()\">';\n  h += '<div class=\"lbl\">Uygulama</div><button class=\"kart kesik\" onclick=\"guncelle()\">Güncellemeleri kontrol et</button>' +\n    '<div class=\"s\" id=\"gm\" style=\"text-align:center\">Sürüm ' + SURUM + '</div>';\n  return h;\n}\nfunction adKaydet() { veri.ad = $('adk').value.trim(); kaydet(); }\nfunction guncelle() { $('gm').textContent = 'Kontrol ediliyor...'; location.href = 'ogun://guncelle/' + Date.now(); }\nfunction guncelSonuc(t) { var e = $('gm'); if (e) e.textContent = t; }\nfunction planAl(bk) { var p = veri.plan[bk] || { ofis: [], menu: 'KT' }; veri.plan[bk] = p; return p; }\nfunction planGun(bk, i) {\n  var p = planAl(bk);\n  p.ofis = p.ofis.indexOf(i) >= 0 ? p.ofis.filter(function (x) { return x !== i; }) : p.ofis.concat([i]).sort();\n  kaydet(); ciz();\n}\nfunction planMenu(bk, m) { planAl(bk).menu = m; kaydet(); ciz(); }\n\nciz();\n</script></body></html>\n";

async function guncelle(wv) {
  const mesaj = t => wv.evaluateJavaScript("guncelSonuc(" + JSON.stringify(t) + ")", false);
  try {
    const r = new Request(KOD_ADRESI + "?t=" + Date.now());
    const yeni = await r.loadString();
    if (r.response.statusCode !== 200 || yeni.indexOf("Script.complete()") < 0) throw new Error("dosya indirilemedi");
    const m = yeni.match(/const SURUM = "([^"]+)"/);
    const ys = m ? m[1] : "?";
    if (ys === SURUM) { await mesaj("Zaten en güncel sürüm (" + SURUM + ")"); return; }
    const f = FileManager.iCloud();
    f.writeString(f.joinPath(f.documentsDirectory(), Script.name() + ".js"), yeni);
    await mesaj("Sürüm " + ys + " yüklendi. Kapatıp tekrar aç.");
  } catch (e) {
    await mesaj("Güncelleme alınamadı: " + e.message);
  }
}

async function uygulama() {
  const ortak = [bugunTarih, gunEkle, anahtar, tarihten, gunIdx, haftaBasi, haftaGunleri, uzunTarih, haftaEtiketi, saat,
    tumSecenekler, secenekBul, durum, ofisGunuMu, gunOgunleri, gunOzeti, sporHafta, haftaHesap, haftaListesi, esc, etiket, raporAdi, raporHTML]
    .map(f => f.toString()).join("\n");
  const guvenli = x => JSON.stringify(x).replace(/</g, "\\u003c");
  const sabitler = { SURUM, EV_YEMEGI_HAFTALIK, GUN_BASLANGIC_SAATI, BOLGELER, OGUNLER, DIGER, ATLA, GUN_ADLARI, GUN_KISA, AYLAR };
  const sabit = Object.keys(sabitler).map(k => "var " + k + " = " + guvenli(sabitler[k]) + ";").join("\n");
  const html = SAYFA.replace("/*__VERI__*/null", () => guvenli(veri))
    .replace("/*__SABIT__*/", () => sabit)
    .replace("/*__ORTAK__*/", () => ortak);
  const wv = new WebView();
  async function senkron() {
    const s = await wv.evaluateJavaScript("JSON.stringify(veri)", false);
    if (s) { veri = JSON.parse(s); kaydet(); }
  }
  wv.shouldAllowRequest = req => {
    const u = String(req.url || "");
    if (u.indexOf("ogun://") === 0) {
      if (u.indexOf("ogun://pdf/") === 0) {
        const k = u.slice(11);
        senkron().then(() => pdfPaylas(tarihten(k))).catch(e => console.error(e));
      } else if (u.indexOf("ogun://guncelle") === 0) {
        guncelle(wv);
      } else {
        senkron().catch(e => console.error(e));
      }
      return false;
    }
    return true;
  };
  await wv.loadHTML(html);
  await wv.present(true);
  try { await senkron(); } catch (e) { }
}

// ================== ÇALIŞTIR ==================
let veri = await oku();
if (!veri.baslangic) { veri.baslangic = anahtar(bugunTarih()); kaydet(); }
if (config.runsInWidget || config.runsInAccessoryWidget) {
  Script.setWidget(widgetYap());
} else {
  await uygulama();
}
Script.complete();
