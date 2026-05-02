import React from 'react';

export default function SkillTag({ skill, type = 'offered' }) {
  // 'offered' could be a blue pill, 'wanted' could be a gray or green pill
  const bgColors = {
    offered: 'bg-blue-100 text-blue-700',
    wanted: 'bg-emerald-100 text-emerald-700',
    default: 'bg-slate-100 text-slate-700'
  };

  const cn = bgColors[type] || bgColors.default;

  return (
    <span className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${cn}`}>
      {skill}
    </span>
  );
}
