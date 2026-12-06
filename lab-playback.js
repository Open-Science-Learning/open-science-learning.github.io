/* Shared playback rate controls; simulation timing remains local. */
let playbackRate=1;const playbackRates=[.0625,.125,.25,.5,1,2];function changePlayback(d){let j=playbackRates.indexOf(playbackRate);playbackRate=playbackRates[Math.max(0,Math.min(playbackRates.length-1,j+d))];document.getElementById('playRate').textContent='Playback: '+playbackRate+'×';document.getElementById('playSlower').disabled=playbackRate===playbackRates[0];document.getElementById('playFaster').disabled=playbackRate===playbackRates.at(-1)}document.getElementById('playSlower').onclick=()=>changePlayback(-1);document.getElementById('playFaster').onclick=()=>changePlayback(1);changePlayback(0);

function playbackDelta(now,last){return Math.min((now-last)/1000,.05)*playbackRate}
