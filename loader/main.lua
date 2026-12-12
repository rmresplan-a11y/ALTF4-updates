require "import"
import "android.widget.*"
import "android.view.*"

local cfg = dofile(activity.getLuaDir() .. "/config.lua")
dofile(activity.getLuaDir() .. "/transport.lua")

local function compareVersion(a,b)
  local function parts(v)
    local t={}
    for n in tostring(v):gmatch("%d+") do t[#t+1]=tonumber(n) end
    return t
  end
  local x,y=parts(a),parts(b)
  for i=1,math.max(#x,#y) do
    local p=x[i] or 0
    local q=y[i] or 0
    if p>q then return 1 elseif p<q then return -1 end
  end
  return 0
end

local function setStatus(s) statusText.setText(s) end

local function checkUpdates()
  setStatus("Checking GitHub for updates…")
  http_get(cfg.MANIFEST_URL,function(code,body)
    activity.runOnUiThread(function()
      if code~=200 then setStatus("GitHub check failed: HTTP "..tostring(code)); return end
      local ok,data=pcall(function() return cjson.decode(body) end)
      if not ok or type(data.apps)~="table" or type(data.apps[cfg.APP_ID])~="table" then
        setStatus("Invalid ALTF4 manifest."); return
      end
      local latest=data.apps[cfg.APP_ID]
      latestVersion.setText("Installed: "..cfg.CURRENT_VERSION.."   Latest: "..tostring(latest.version or "?"))
      notesText.setText(latest.release_notes or "No release notes.")
      if latest.version and compareVersion(latest.version,cfg.CURRENT_VERSION)>0 then
        setStatus("Update available. Review the release before installing.")
        updateButton.setEnabled(true)
        updateButton.setOnClickListener(View.OnClickListener{
          onClick=function()
            if not latest.package or not latest.sha256 then
              setStatus("Release package metadata is incomplete.")
              return
            end
            setStatus("Package available: "..latest.package..". Download and apply flow must be configured.")
            -- Next implementation step: download package, verify SHA-256,
            -- unpack to a staging directory, and ask user to confirm apply.
            -- Do not execute downloaded Lua automatically.
          end
        })
      else
        setStatus("ALTF4 is up to date.")
        updateButton.setEnabled(false)
      end
    end)
  end)
end

activity.setTitle("ALTF4 Online Updates")
activity.setTheme(android.R.style.Theme_Material_NoActionBar)
local layout={
  LinearLayout,orientation="vertical",padding="20dp",background=0xFF0B0E12,
  {TextView,text="ALTF4",textSize="27sp",textColor=0xFFF2F5F7},
  {TextView,text="GITHUB UPDATE CLIENT",textSize="10sp",textColor=0xFF9BA8B2,paddingBottom="18dp"},
  {TextView,id="latestVersion",text="Installed: "..cfg.CURRENT_VERSION.."   Latest: —",textColor=0xFFFFFFFF},
  {TextView,id="notesText",text="Release notes will appear here.",textColor=0xFFB8C4CC,paddingTop="12dp",paddingBottom="12dp"},
  {TextView,id="statusText",text="Ready.",textColor=0xFFD8E0E5,paddingBottom="12dp"},
  {Button,text="CHECK FOR UPDATES",onClick=checkUpdates},
  {Button,id="updateButton",text="REVIEW UPDATE",enabled=false}
}
activity.setContentView(loadlayout(layout))
