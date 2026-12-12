const $ = id => document.getElementById(id);
let connected = false;
let manifest = null;
const api = (path) => `https://api.github.com/repos/${encodeURIComponent($("owner").value.trim())}/${encodeURIComponent($("repo").value.trim())}/contents/${path}`;
const headers = () => ({
  "Accept": "application/vnd.github+json",
  "Authorization": `Bearer ${$("token").value.trim()}`,
  "X-GitHub-Api-Version": "2022-11-28"
});
function status(text, error=false) { $("connection").textContent=text; $("connection").style.color=error?"#ff9d9d":"#c6d4dc"; }
async function getFile(path) {
  const r=await fetch(api(path),{headers:headers()});
  if(!r.ok) throw new Error(`GitHub ${r.status}: ${await r.text()}`);
  const data=await r.json();
  const raw=atob(data.content.replace(/\n/g,""));
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  return {text:new TextDecoder().decode(bytes),sha:data.sha};
}
async function putFile(path,bytes,message,sha) {
  let binary="";
  for(let i=0;i<bytes.length;i+=0x8000) binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  const body={message,content:btoa(binary)};
  if(sha) body.sha=sha;
  const r=await fetch(api(path),{method:"PUT",headers:{...headers(),"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!r.ok) throw new Error(`Upload ${path} failed (${r.status}): ${await r.text()}`);
  return r.json();
}
async function sha256(file) {
  const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
$("connect").onclick=async()=>{
  try {
    if(!$("owner").value.trim()||!$("repo").value.trim()||!$("token").value.trim()) throw new Error("Enter owner, repository and token.");
    status("Checking…");
    const r=await fetch(`https://api.github.com/repos/${encodeURIComponent($("owner").value.trim())}/${encodeURIComponent($("repo").value.trim())}`,{headers:headers()});
    if(!r.ok) throw new Error(`GitHub ${r.status}: ${await r.text()}`);
    const f=await getFile("updates/manifest.json");
    manifest=JSON.parse(f.text);
    $("manifest").textContent=JSON.stringify(manifest,null,2);
    connected=true;$("publish").disabled=false;status("Connected");
  } catch(e){connected=false;$("publish").disabled=true;status(e.message,true);}
};
$("publish").onclick=async()=>{
  try {
    if(!connected||!manifest) throw new Error("Connect to GitHub first.");
    const file=$("package").files[0];
    const app=$("app").value, version=$("version").value.trim();
    if(!/^\d+\.\d+\.\d+([+-][0-9A-Za-z.-]+)?$/.test(version)) throw new Error("Use a version like 1.0.1.");
    if(!file||!file.name.toLowerCase().endsWith(".zip")) throw new Error("Choose a ZIP package.");
    $("publish").disabled=true;$("result").textContent="Calculating hash…";
    const hash=await sha256(file);
    const bytes=new Uint8Array(await file.arrayBuffer());
    const packagePath=`updates/packages/${app}-${version}.zip`;
    await putFile(packagePath,bytes,`Publish ${app} ${version}`);
    const release={app,version,release_notes:$("notes").value.trim(),package:packagePath,sha256:hash,published_at:new Date().toISOString()};
    const releaseBytes=new TextEncoder().encode(JSON.stringify(release,null,2)+"\n");
    await putFile(`updates/releases/${app}-${version}.json`,releaseBytes,`Add ${app} release metadata`);
    manifest.updated_at=new Date().toISOString();
    manifest.apps[app]={version,release_notes:release.release_notes,package:packagePath,sha256:hash};
    const old=await getFile("updates/manifest.json");
    await putFile("updates/manifest.json",new TextEncoder().encode(JSON.stringify(manifest,null,2)+"\n"),`Update ALTF4 ${app} manifest`,old.sha);
    $("manifest").textContent=JSON.stringify(manifest,null,2);
    $("result").textContent=`Published ${app} ${version}. SHA-256: ${hash}`;
  } catch(e){$("result").textContent=e.message;}
  finally{$("publish").disabled=!connected;}
};
