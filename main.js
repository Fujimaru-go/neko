
let model, maxPredictions, videoEl, overlayEl, ctx, stream=null, logs=[];
const $ = (id)=>document.getElementById(id);
const formatProb = (p)=>(p*100).toFixed(1)+"%";
function setStatus(m){$("status").textContent=m} function enable(el,on=true){el.disabled=!on}

function getConstraints(){
  const facing=$("facingMode").value||"environment";
  const res=$("resolution").value||"640x480"; const [w,h]=res.split("x").map(Number);
  return {audio:false, video:{facingMode:facing, width:{ideal:w}, height:{ideal:h}}};
}

async function loadModel(){
  try{
    const base = MODEL_BASE_URL.replace(/\/$/,"");
    const modelURL = `${base}/model.json`; const metadataURL = `${base}/metadata.json`;
    setStatus("モデル読み込み中…");
    model = await tmImage.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();
    setStatus(`モデルOK（クラス数:${maxPredictions}）`);
    enable($("btnStartCam"), true);
  }catch(e){ console.error(e); setStatus("モデル読み込みエラー"); alert("model.json のURLや配置を確認してください。"); }
}

async function startCamera(){
  try{
    if(stream) return; setStatus("カメラ起動中…");
    videoEl=$("video"); overlayEl=$("overlay"); ctx=overlayEl.getContext("2d");
    videoEl.setAttribute("playsinline","true"); videoEl.setAttribute("autoplay","true"); videoEl.setAttribute("muted","true");
    stream = await navigator.mediaDevices.getUserMedia(getConstraints());
    videoEl.srcObject=stream; await videoEl.play();
    const resize=()=>{ const w=videoEl.videoWidth||640, h=videoEl.videoHeight||480; overlayEl.width=w; overlayEl.height=h; };
    videoEl.addEventListener("loadedmetadata", resize); resize();
    setStatus("推定中…"); enable($("btnStopCam"),true); enable($("btnCaptureLog"),true); requestAnimationFrame(loop);
  }catch(e){ console.error(e); setStatus("カメラ起動失敗"); alert("HTTPSとカメラ権限を確認してください。"); }
}
function stopCamera(){ if(stream){stream.getTracks().forEach(t=>t.stop()); stream=null; setStatus("カメラ停止中"); enable($("btnStopCam"),false); enable($("btnCaptureLog"),false);} }

async function loop(){
  if(!stream) return;
  try{
    const prediction = await model.predict(videoEl);
    const preds = prediction.map(p=>({className:p.className, probability:p.probability})).sort((a,b)=>b.probability-a.probability);
    const top = preds[0];
    ctx.clearRect(0,0,overlayEl.width,overlayEl.height);
    ctx.fillStyle="rgba(0,0,0,0.3)"; ctx.fillRect(0,overlayEl.height-60,overlayEl.width,60);
    ctx.fillStyle="#22d3ee"; ctx.font="bold 28px system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
    ctx.fillText(`${top.className}  ${formatProb(top.probability)}`,16, overlayEl.height-20);
    $("prediction").textContent = `いまの推定：${top.className}（${formatProb(top.probability)}）`;
    $("probs").innerHTML = preds.map(p=>`${p.className.padEnd(6,"　")} : ${(p.probability*100).toFixed(1)}%`).join("<br>");
  }catch(e){ console.error(e); }
  setTimeout(()=>requestAnimationFrame(loop), PRED_INTERVAL_MS);
}

// Logs
function loadLogs(){ try{logs=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")}catch{logs=[]} renderLogSummary(); }
function saveLogs(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(logs)); renderLogSummary(); }
function renderLogSummary(){
  const s=logs.slice(-10).map(r=>`${r.timestamp} / ${r.top_class} (${(r.top_prob*100).toFixed(1)}%) / T:${r.temp_c??""} H:${r.humid_pct??""} / ${r.noise??""} / ${r.event??""}`).join("\n");
  $("logSummary").textContent = logs.length ? `ログ件数:${logs.length}\n直近10件:\n${s}` : "ログはまだありません。";
}
function captureNow(){
  if(!model||!stream) return;
  model.predict(videoEl).then(prediction=>{
    const preds=prediction.map(p=>({name:p.className, prob:p.probability})).sort((a,b)=>b.probability-a.probability);
    const top=preds[0];
    const now=new Date();
    logs.push({
      timestamp: now.toISOString(),
      top_class: top.name, top_prob: top.prob,
      probs: preds, temp_c: parseFloat($("temp").value||""),
      humid_pct: parseFloat($("humid").value||""),
      noise: $("noise").value||"", event: $("event").value||""
    }); saveLogs();
  });
}
function exportCsv(){
  if(!logs.length){ alert("ログがありません"); return; }
  const header=["timestamp","top_class","top_prob","temp_c","humid_pct","noise","event","probs_json"];
  const rows=logs.map(r=>[r.timestamp,r.top_class,r.top_prob,(r.temp_c??""),(r.humid_pct??""),`"${(r.noise??"").replaceAll('"','""')}"`,`"${(r.event??"").replaceAll('"','""')}"`,`"${JSON.stringify(r.probs).replaceAll('"','""')}"`]);
  const csv=[header.join(","),...rows.map(r=>r.join(","))].join("\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="neko_mood_logs.csv"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
function clearLog(){ if(confirm("すべてのログを削除しますか？")){ logs=[]; saveLogs(); } }

window.addEventListener("DOMContentLoaded",()=>{
  $("btnLoadModel").addEventListener("click", loadModel);
  $("btnStartCam").addEventListener("click", startCamera);
  $("btnStopCam").addEventListener("click", stopCamera);
  $("btnCaptureLog").addEventListener("click", captureNow);
  $("btnExportCsv").addEventListener("click", exportCsv);
  $("btnClearLog").addEventListener("click", clearLog);
  loadLogs();
});
