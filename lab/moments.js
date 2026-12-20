// Shared by the browser and the optional local MCP process. No network or file reads.
(function (api) {
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.LuyanMoments = api;
})((() => {
  'use strict';
  // Manually indexed scene titles for the 45-second portrait film. These are
  // screen cues, not a speech transcript. Keywords only apply to this example.
  const scenes = [
    [0, '我喜欢用技术，把日常的小乐趣做成产品。', 'I build products around the little things that make everyday life fun.', '张丹 介绍 开头 独立开发者 intro Dan Zhang'],
    [3, '拼这只猫，该买哪些颜色？', 'Which colors do I need for this cat?', 'Petrelic 拼豆 猫咪 照片 选色 配色 beads photo'],
    [6.25, '逐格标出色号', 'See the color code for each bead.', 'Petrelic 拼豆 图纸 色号 48×48 像素 pattern'],
    [9.5, '备料清单，10 色，1,348 颗', 'A shopping list of 1,348 beads in 10 colors.', 'Petrelic 拼豆 用量 数量 多少颗 几颗 备料 色号 材料 bead count'],
    [12.75, '预览拼豆效果，导出图纸', 'Preview the bead art and export a pattern.', 'Petrelic 下载 拼豆图纸 export'],
    [16, '两小时的访谈，哪几段值得发？', 'Which moments from a two-hour interview are worth sharing?', 'Luyan 录言 切片 导入 长视频 转录 逐字稿 访谈 transcript'],
    [19.25, 'AI 找出高光，按精彩程度打分', 'AI finds and ranks the highlights.', 'Luyan 录言 金句 精彩片段 高光 打分 推荐 评分 highlight'],
    [22.5, '横屏剪成竖屏，字幕逐词高亮', 'Crop for vertical video and highlight each word.', 'Luyan 录言 横转竖 横屏转竖屏 长视频变短视频 剪辑 切片 字幕 剪短片 captions subtitles vertical clip'],
    [24.21, '做定制袜，别只看正面。转到背面看一眼。', 'For custom socks, check the back as well as the front.', 'Luyan 录言 访谈 金句 背面 正面 翻面'],
    [26.2, '一场访谈，剪出 8 条短片', 'Turn one interview into eight short clips.', 'Luyan 录言 导出 文案 标题 发布 自动剪辑 短视频 export copy'],
    [29, '选一张照片，预览满版印花', 'Preview an all-over print from one photo.', 'Toevibe 定制袜子 高筒袜 印花 socks'],
    [32.25, '360° 旋转预览', 'Rotate the sock and try four colors.', 'Toevibe 袜子 换色 配色 旋转 3D 背面 颜色 socks rotate'],
    [35.5, '后跟的拼色，会切掉猫脸吗？', 'Will the heel cut through the cat’s face?', 'Toevibe 袜子 脚跟 袜跟 后跟 猫咪 印花 调整前 调整后 拼色区 遮住猫脸 socks print heel'],
    [38.75, '先看样袜，确认后再生产。', 'Check the sample before production.', 'Toevibe 设计预览 样袜实拍 生产 打样 工厂 对比 龙纹 sample production'],
    [42, '聊聊你想做的产品。', 'Tell me about the product you want to make.', '联系 合作 片尾 张丹 contact Dan Zhang']
  ];
  function timecode(seconds) {
    const ms = Math.round(seconds * 1000);
    const part = n => String(n).padStart(2, '0');
    return part(Math.floor(ms / 3600000)) + ':' + part(Math.floor(ms / 60000) % 60) + ':' +
      part(Math.floor(ms / 1000) % 60) + '.' + String(ms % 1000).padStart(3, '0');
  }
  const sample = scenes.map(([start, text, en, keywords], i) => ({
    start, end: scenes[i+1]?.[0] ?? 45, text, en, keywords
  }));
  const timestamp = /^(?:(\d{1,4}):)?([0-5]\d):([0-5]\d)[,.](\d{1,3})$/;
  function seconds(s) {
    const m = timestamp.exec(s);
    if (!m) return NaN;
    return Number(m[1] || 0)*3600 + Number(m[2])*60 + Number(m[3]) + Number(m[4].padEnd(3,'0'))/1000;
  }
  function parseCues(input) {
    if (typeof input !== 'string' || !input.trim()) throw new Error('Expected non-empty SRT or WebVTT text.');
    if (new TextEncoder().encode(input).length > 2097152) throw new Error('Subtitles must be at most 2 MiB.');
    const cues = [];
    const blocks = input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split(/\n[ \t]*\n/);
    for (const block of blocks) {
      const lines = block.trim().split('\n');
      if (/^(NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) continue;
      const i = lines[0].includes('-->') ? 0 : 1;
      const stamp = lines[i]?.trim().match(/^(\S+)\s*-->\s*(\S+)/);
      if (!stamp) continue;
      const start=seconds(stamp[1]), end=seconds(stamp[2]);
      if (!(end>start)) continue;
      const text = lines.slice(i+1).join(' ').replace(/<[^<>\n]{0,240}>/g,'')
        .replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')
        .replace(/\s+/gu,' ').trim();
      if (text) cues.push({start,end,text});
    }
    if (!cues.length) throw new Error('No valid timed cues. Use an SRT or WebVTT file.');
    return cues.sort((a,b)=>a.start-b.start);
  }
  function normalize(value) {
    return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  }
  function search(cues, query, limit=5, english=false) {
    if (typeof query !== 'string' || query.length>160 || !normalize(query)) throw new Error('Enter a search term of 1–160 characters.');
    if (!Number.isInteger(limit) || limit<1 || limit>10) throw new Error('Limit must be 1–10.');
    const phrase=normalize(query);
    const terms=new Set();
    const parts=query.normalize('NFKC').toLowerCase().match(/[\p{Script=Han}]+|[\p{Script=Latin}\p{N}]+/gu);
    for (const token of parts||[]) {
      if (/\p{Script=Han}/u.test(token)) {
        for(let i=0;i<token.length-1;i++) terms.add(token.slice(i,i+2));
      } else if (token.length>1 && !/^(and|are|the|how|can|for|you|which|that|was|with|this|from|find|what|when|where|show|will|does|did|has|to|me|is|it|of|do|in|my|an|on|at|as|we)$/.test(token)) terms.add(token);
    }
    const ranked=[];
    for (const cue of cues) {
      const caption=normalize(cue.text), translation=normalize(cue.en||'');
      const extra=(cue.keywords||'').toLowerCase();
      const line=caption+' '+translation;
      const exact=line.includes(phrase);
      let score=exact ? 1000 : extra.includes(phrase) ? 180 : 0;
      for(const term of terms){
        if(line.includes(term)) score+=9;
        else if(extra.includes(term)) score+=6;
      }
      if(score>0)ranked.push({cue,score});
    }
    ranked.sort((a,b)=>b.score-a.score || a.cue.start-b.cue.start);
    return {source:cues===sample?'sample':'subtitles',total:ranked.length,matches:ranked.slice(0,limit).map(({cue})=>({
      start:cue.start,end:cue.end,time:timecode(cue.start),text:english&&cue.en?cue.en:cue.text
    }))};
  }
  function findMoments({query,subtitles,limit}) {
    return search(subtitles===undefined ? sample : parseCues(subtitles),query,limit);
  }
  return {sample,timecode,parseCues,search,findMoments};
})());
