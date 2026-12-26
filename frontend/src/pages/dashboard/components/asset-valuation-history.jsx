import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, clearStoredUserInfo, getStoredUserInfo } from '../../../utils/config.js';

const SERIES = [
   { key: 'investedTotal', label: '총 매입금액', color: 'var(--portfolio-invested-color)' },
   { key: 'marketTotal', label: '총 평가금액', color: 'var(--portfolio-market-color)' },
   { key: 'profitTotal', label: '평가손익', color: 'var(--portfolio-profit-color)' },
   { key: 'dayProfitTotal', label: '전일비손익', color: 'var(--portfolio-day-color)' },
];

const money = (value) => `${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 }).format(value)}원`;

export const AssetValuationHistory = () => {
   const navigate = useNavigate();
   const [history, setHistory] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');

   useEffect(() => {
      const userInfo = getStoredUserInfo();
      if (!userInfo?.token) {
         navigate('/', { replace: true });
         return;
      }

      axios.get(`${API_BASE_URL}/watchlist/asset-valuation-history`, {
         headers: { Authorization: `Bearer ${userInfo.token}` },
      }).then(({ data }) => {
         setHistory(data.history || []);
      }).catch((err) => {
         if (err.response?.status === 401) {
            clearStoredUserInfo();
            navigate('/', { replace: true });
            return;
         }
         setError(err.response?.data?.message || '포트폴리오 이력을 불러오지 못했습니다.');
      }).finally(() => setLoading(false));
   }, [navigate]);

   const chart = useMemo(() => {
      if (!history.length) return null;
      const width = 900;
      const height = 370;
      const padding = { top: 32, right: 86, bottom: 48, left: 86 };
      const expandRange = (values) => {
         let min = Math.min(...values);
         let max = Math.max(...values);
         if (min === max) {
            min -= Math.abs(min) * 0.05 || 1;
            max += Math.abs(max) * 0.05 || 1;
         }
         const span = max - min;
         return { min: min - span * 0.08, max: max + span * 0.08 };
      };
      const moneyRange = expandRange(history.flatMap((point) => [Number(point.investedTotal), Number(point.marketTotal)]));
      const profitRange = expandRange(history.flatMap((point) => [
         Number(point.profitTotal),
         point.dayProfitTotal === null || point.dayProfitTotal === undefined ? Number(point.profitTotal) : Number(point.dayProfitTotal),
      ]));
      const plotWidth = width - padding.left - padding.right;
      const plotHeight = height - padding.top - padding.bottom;
      const x = (index) => padding.left + (history.length < 2 ? plotWidth / 2 : (index / (history.length - 1)) * plotWidth);
      const yForRange = (value, range) => padding.top + ((range.max - value) / (range.max - range.min)) * plotHeight;
      const lines = SERIES.map((series) => ({
         ...series,
         y: (value) => yForRange(value, series.key === 'investedTotal' || series.key === 'marketTotal' ? moneyRange : profitRange),
         path: history.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${yForRange(Number(point[series.key]), series.key === 'investedTotal' || series.key === 'marketTotal' ? moneyRange : profitRange)}`).join(' '),
      }));
      const moneyTicks = Array.from({ length: 5 }, (_, index) => moneyRange.max - ((moneyRange.max - moneyRange.min) * index) / 4);
      const profitTicks = Array.from({ length: 5 }, (_, index) => profitRange.max - ((profitRange.max - profitRange.min) * index) / 4);
      const labels = [0, Math.floor((history.length - 1) / 2), history.length - 1]
         .filter((index, position, all) => all.indexOf(index) === position)
         .map((index) => ({ x: x(index), text: history[index].date.slice(5).replace('-', '/') }));
      return { width, height, padding, plotWidth, plotHeight, x, lines, moneyTicks, profitTicks, labels };
   }, [history]);

   return (
      <div className='min-h-screen w-full bg-neutral-50 md:py-8'>
         <main className='container mx-auto w-full max-w-5xl bg-white px-4 py-6 md:rounded-md md:p-8 md:shadow-md'>
            <button
               type='button'
               onClick={() => navigate('/dashboard')}
               className='mb-5 inline-flex items-center gap-2 rounded px-2 py-1.5 text-sm font-semibold text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            >
               <ArrowLeftIcon className='h-4 w-4' aria-hidden='true' />
               자산 평가 & 시세 요약
            </button>
            <div className='mb-5'>
               <p className='text-[11px] font-semibold tracking-wider text-neutral-400 uppercase'>
                  Financial Investment Asset Valuation
               </p>
               <h2 className='text-lg md:text-xl font-bold text-neutral-800 mt-0.5'>
                  금융 투자 자산 평가 이력
               </h2>
               <p className='text-sm text-neutral-500 mt-0.5'>
                  매일 장 마감 후 기록한 (종가 기준) 일별 금액 및 손익 이력입니다.
               </p>
            </div>

            <section className='rounded-md border border-neutral-200 shadow-sm bg-white p-4 md:p-6' aria-label='일별 포트폴리오 그래프'>
               <div className='mb-4 flex flex-wrap gap-x-5 gap-y-2'>
                  {SERIES.map((series) => (
                     <span key={series.key} className='inline-flex items-center gap-2 text-xs font-semibold text-neutral-600'>
                        <span className='h-2.5 w-2.5 rounded-full' style={{ backgroundColor: series.color }} />
                        {series.label}
                     </span>
                  ))}
               </div>
               {loading ? (
                  <p className='py-20 text-center text-sm text-neutral-500'>
                     그래프를 불러오는 중입니다.
                  </p>
               ) : error ? (
                  <p className='py-20 text-center text-sm text-red-600'>
                     {error}
                  </p>
               ) : !chart ? (
                  <p className='py-20 text-center text-sm leading-6 text-neutral-500'>
                     아직 저장된 종가 이력이 없습니다.<br />장 마감 후 첫 데이터가 저장되면 그래프에 표시됩니다.
                  </p>
               ) : (
                  <div className='w-full'>
                     <svg viewBox={`0 0 ${chart.width} ${chart.height}`} className='block h-auto w-full' role='img' aria-label='일별 총 매입금액, 총 평가금액, 평가손익 그래프'>
                        <text x={chart.padding.left} y='14' className='fill-neutral-500' fontSize='10'>
                           금액
                        </text>
                        <text x={chart.width - chart.padding.right} y='14' textAnchor='end' className='fill-neutral-500' fontSize='10'>
                           손익
                        </text>
                        {chart.moneyTicks.map((tick, index) => {
                           const y = chart.lines[0].y(tick);
                           return (
                              <g key={index}>
                                 <line x1={chart.padding.left} x2={chart.width - chart.padding.right} y1={y} y2={y} stroke='currentColor' className='text-neutral-200' strokeDasharray='3 5' />
                                 <text x={chart.padding.left - 10} y={y + 4} textAnchor='end' className='fill-neutral-500' fontSize='11'>
                                    {new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 2 }).format(tick)}
                                 </text>
                                 <text x={chart.width - chart.padding.right + 10} y={y + 4} textAnchor='start' className='fill-neutral-500' fontSize='11'>
                                    {new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 2 }).format(chart.profitTicks[index])}
                                 </text>
                              </g>
                           );
                        })}
                        {chart.lines.map((line) => (
                           <g key={line.key}>
                              <path d={line.path} fill='none' stroke={line.color} strokeWidth='3' strokeLinecap='round' strokeLinejoin='round' />
                              {history.map((point, index) => (
                                 <circle
                                    key={`${line.key}-${point.date}`}
                                    cx={chart.x(index)}
                                    cy={line.y(Number(point[line.key]))}
                                    r={history.length === 1 ? 6 : 4}
                                    fill={line.color}
                                    stroke='white'
                                    strokeWidth='2'
                                 />
                              ))}
                           </g>
                        ))}
                        {chart.labels.map((label, index) => (
                           <text key={`${label.text}-${index}`} x={label.x} y={chart.height - 14} textAnchor='middle' className='fill-neutral-500' fontSize='11'>
                              {label.text}
                           </text>
                        ))}
                     </svg>
                  </div>
               )}
               {history.length > 0 && (
                  <p className='mt-3 text-right text-xs text-neutral-500'>
                     LAST UPDATED : {history[history.length - 1].date}
                  </p>
               )}
            </section>

            {history.length > 0 && (
               <section className='mt-5' aria-label='일별 포트폴리오 기록'>
                  <h2 className='py-3 text-lg md:text-xl font-bold text-neutral-800'>
                     종가 기준 일별 데이터
                  </h2>
                  <div className='w-full overflow-hidden rounded-md border border-neutral-200 shadow-sm bg-white'>
                     <table className='w-full table-fixed text-[10px] sm:text-xs'>
                        <thead className='bg-neutral-50 text-neutral-500'>
                           <tr>
                              <th className='px-1.5 py-2 text-left font-semibold sm:px-3 sm:py-3'>
                                 날짜
                              </th>
                              <th className='hidden px-1.5 py-2 text-right font-semibold sm:table-cell sm:px-3 sm:py-3'>
                                 매입금액
                              </th>
                              <th className='px-1.5 py-2 text-right font-semibold sm:px-3 sm:py-3'>
                                 평가금액
                              </th>
                              <th className='px-1.5 py-2 text-right font-semibold sm:px-3 sm:py-3'>
                                 평가손익
                              </th>
                              <th className='px-1.5 py-2 text-right font-semibold sm:px-3 sm:py-3'>
                                 전일비손익
                              </th>
                           </tr>
                        </thead>
                        <tbody>
                           {[...history].reverse().map((item, index) => (
                              <tr key={item.date} className={`border-t border-neutral-100 ${index % 2 === 0 ? 'bg-neutral-50/40' : 'bg-white'}`}>
                                 <th scope='row' className='truncate px-1.5 py-2 text-left font-medium tabular-nums text-neutral-700 sm:px-3 sm:py-3'>
                                    {item.date}
                                 </th>
                                 <td className='hidden truncate px-1.5 py-2 text-right tabular-nums text-neutral-700 sm:table-cell sm:px-3 sm:py-3'>
                                    {money(Number(item.investedTotal))}
                                 </td>
                                 <td className='truncate px-1.5 py-2 text-right tabular-nums text-neutral-700 sm:px-3 sm:py-3'>
                                    {money(Number(item.marketTotal))}
                                 </td>
                                 <td className='px-1.5 py-2 text-right tabular-nums sm:px-3 sm:py-3'>
                                    <div className='flex max-w-full flex-col items-end gap-0.5 overflow-hidden'>
                                    <span className={`max-w-full truncate font-semibold ${Number(item.profitTotal) > 0 ? 'text-red-600' : Number(item.profitTotal) < 0 ? 'text-blue-700' : 'text-neutral-600'}`}>
                                       {Number(item.profitTotal) > 0 ? '+' : ''}{money(Number(item.profitTotal))}
                                    </span>
                                    <span className={`text-[9px] sm:text-[10px] ${Number(item.profitTotal) > 0 ? 'text-red-600' : Number(item.profitTotal) < 0 ? 'text-blue-700' : 'text-neutral-500'}`}>
                                       {Number(item.investedTotal) > 0
                                          ? `(${Number(item.profitTotal) > 0 ? '+' : ''}${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format((Number(item.profitTotal) / Number(item.investedTotal)) * 100)}%)`
                                          : '—'}
                                    </span>
                                    </div>
                                 </td>
                                 <td className={`truncate px-1.5 py-2 text-right tabular-nums sm:px-3 sm:py-3 ${Number(item.dayProfitTotal) > 0 ? 'text-red-600' : Number(item.dayProfitTotal) < 0 ? 'text-blue-700' : 'text-neutral-600'}`}>
                                    {item.dayProfitTotal === null || item.dayProfitTotal === undefined ? '—' : (
                                       <>
                                          <span className='block truncate'>
                                             {Number(item.dayProfitTotal) > 0 ? '+' : ''}{money(Number(item.dayProfitTotal))}
                                          </span>
                                          <span className='block text-[9px] sm:text-[10px]'>
                                             {Number(item.marketTotal) - Number(item.dayProfitTotal) > 0
                                                ? `(${Number(item.dayProfitTotal) > 0 ? '+' : ''}${new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 }).format(Number(item.dayProfitTotal) / (Number(item.marketTotal) - Number(item.dayProfitTotal)) * 100)}%)`
                                                : '—'}
                                          </span>
                                       </>
                                    )}
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </section>
            )}

         </main>
      </div>
   );
};
