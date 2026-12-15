var version = '5.0';
var error_text = ' - Error occurs! Kantai3D is currently unavailable. Please wait for the developer to update the plugin.';
var setting_text1 = '120 FPS\n\nKantai3D V' + version + '\n\nCurrent CG 3D';
var setting_text2 = 'Toggle 3D for the latest CG\n(ID: {{cgId}}).\nTurn off to disable 3D for\nthis CG only.\n\nChanges apply immediately.';

window.__k3dConfig = {
    platform: 'poi',
    enableFpsToggle: true,
    text1: setting_text1,
    text2: setting_text2
};

var xhr = new XMLHttpRequest();
xhr.open("GET", window.location.protocol + '//' + window.location.hostname + '/kcs2/js/main.js', true);
xhr.onreadystatechange = () => {
    if (xhr.readyState === XMLHttpRequest.DONE && xhr.status === 200) {
        var result = xhr.responseText;
        fetch("https://cdn.jsdelivr.net/gh/laplamgor/kantai3d-depth-maps@master/metadata2.md")
            .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.text();
            })
            .then(function (metadataMd) {
                var patchedMainJs = patchMainJs(result, metadataMd);
                Function(patchedMainJs + ";KCS.init();")();
            })
            .catch(function (err) {
                alert("Unable to load Kantai3D metadata." + err);
                Function(result + ";KCS.init();")();
            });
    }
};
xhr.send();

function patchMainJs(contents, metadataMd) {
    contents = contents.toString();
    var oldContents = contents;
    var append = [];
    var patchCount = 0;
    var sections = metadataMd.replace(/\r\n?/g, '\n').split(/^(?=## (?:patch:|append\b))/im);

    for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        var patchMatch = /^## patch:\s*(.+)/i.exec(sec);
        var isAppend = !patchMatch && /^## append\b/i.test(sec);
        if (!patchMatch && !isAppend) continue;

        var pattern = null, replacement = null, m;
        var fenceRe = /^(`{3,})(regex|js)[ \t]*\n([\s\S]*?)\n\1[ \t]*$/gm;
        while ((m = fenceRe.exec(sec)) !== null) {
            if (isAppend && m[2] === 'js') append.push(m[3]);
            else if (m[2] === 'regex' && pattern === null) pattern = m[3];
            else if (m[2] === 'js' && replacement === null) replacement = m[3];
        }
        if (!patchMatch || pattern === null || replacement === null) continue;

        patchCount++;
        var match = new RegExp(pattern).exec(contents);
        if (!match) {
            alert(patchMatch[1].trim() + error_text);
            return oldContents;
        }
        var resolved = replacement.replace(/\{\{(\d+)\}\}/g, function (_, idx) {
            return match[Number(idx)] || '';
        });
        contents = contents.slice(0, match.index) + resolved + contents.slice(match.index + match[0].length);
    }

    if (patchCount === 0) {
        alert('METADATA' + error_text);
        return oldContents;
    }
    return append.length ? contents + '\n' + append.join('\n') : contents;
}
