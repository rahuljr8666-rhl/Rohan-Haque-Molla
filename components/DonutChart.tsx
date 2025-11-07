import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface DonutChartProps {
  data: { name: string; amount: number }[];
  currency: string;
  title: string;
  colors: string[];
  emptyMessage: string;
}

const DonutChart: React.FC<DonutChartProps> = ({ data, currency, title, colors, emptyMessage }) => {
  const { language } = useLanguage();
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);
  
  const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-4">
        <h3 className="text-lg font-bold text-slate-200 mb-2">{title}</h3>
        <p className="text-slate-400">{emptyMessage}</p>
      </div>
    );
  }

  const chartSize = 180;
  const radius = chartSize / 2;
  const innerRadius = radius * 0.6;
  let cumulativePercent = 0;

  const getCoordinatesForPercent = (percent: number) => {
    const x = radius + radius * Math.cos(2 * Math.PI * percent);
    const y = radius + radius * Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const segments = data.map((item, index) => {
    const percent = item.amount / totalAmount;
    const [startX, startY] = getCoordinatesForPercent(cumulativePercent);
    cumulativePercent += percent;
    const [endX, endY] = getCoordinatesForPercent(cumulativePercent);
    const largeArcFlag = percent > 0.5 ? 1 : 0;

    const pathData = [
      `M ${startX} ${startY}`, // Move
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`, // Arc
      `L ${radius} ${radius}`, // Line to center
    ].join(' ');

    return {
      ...item,
      pathData,
      color: colors[index % colors.length],
      percent: (percent * 100).toFixed(1),
    };
  });

  return (
    <div className="flex flex-col">
      <h3 className="text-lg font-bold text-slate-200 text-center mb-4">{title}</h3>
      <div className="relative w-full flex justify-center items-center" style={{ height: `${chartSize}px`}}>
        <svg width={chartSize} height={chartSize} viewBox={`0 0 ${chartSize} ${chartSize}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={radius} cy={radius} r={radius} fill="#334155" />
          {segments.map((segment) => (
            <path
              key={segment.name}
              d={segment.pathData}
              fill={segment.color}
              onMouseEnter={() => setHoveredSegment(segment.name)}
              onMouseLeave={() => setHoveredSegment(null)}
              className="transition-transform duration-200"
              style={{ transform: hoveredSegment === segment.name ? 'scale(1.05)' : 'scale(1)', transformOrigin: 'center center'}}
            />
          ))}
          <circle cx={radius} cy={radius} r={innerRadius} fill="#1e293b" />
        </svg>
        <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-bold text-slate-100">
              {new Intl.NumberFormat(language, { style: 'currency', currency, maximumFractionDigits: 0 }).format(totalAmount)}
            </span>
            <span className="text-xs text-slate-400">Total</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2 max-h-48 overflow-y-auto pr-2">
        {segments.map((segment) => (
          <li 
            key={segment.name} 
            className="flex items-center justify-between text-sm p-1 rounded-md"
            onMouseEnter={() => setHoveredSegment(segment.name)}
            onMouseLeave={() => setHoveredSegment(null)}
            style={{ backgroundColor: hoveredSegment === segment.name ? 'rgba(255, 255, 255, 0.05)' : 'transparent' }}
          >
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: segment.color }}></span>
              <span className="text-slate-300 capitalize">{segment.name}</span>
              <span className="text-slate-400">({segment.percent}%)</span>
            </div>
            <span className="font-medium text-slate-200">
              {new Intl.NumberFormat(language, { style: 'currency', currency }).format(segment.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default DonutChart;