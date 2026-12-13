// Small, single-weight pictograms. The crest combines the two islands and dawn.
const paths={
 hand:'<path d="M8.3 12.2V5.3a1.6 1.6 0 0 1 3.2 0v5.5-7.2a1.6 1.6 0 0 1 3.2 0v7.2-5.6a1.6 1.6 0 0 1 3.2 0v6.6-3.4a1.6 1.6 0 0 1 3.2 0v5.3c0 4.8-2.7 8-7.6 8-3.5 0-5-1.2-7-3.8l-3.9-5.1c-1.2-1.9.8-3.4 2.3-2.1l3.4 3.1z"/><path d="M14 13.1v4.5m-2.25-2.25h4.5"/>',
 up:'<path d="m2 20 6.5-10 3.7 5.2 2.7-3.9L22 20H2zM12 9V2m-3.5 3.5L12 2l3.5 3.5"/><path d="m6.1 13.7 2.5 1.1 2.2-1.1"/>',
 down:'<path d="M12 3v10m-4-4 4 4 4-4M2 8h3l4 9h6l4-9h3M2 21q2.5-2 5 0t5 0q2.5-2 5 0t5 0"/>',
 rain:'<path d="M6.8 14.5H6a4.4 4.4 0 0 1-.2-8.8A6.1 6.1 0 0 1 17.2 7a3.8 3.8 0 1 1 .9 7.5H17M10 14.5h4M8 18l-1.4 2.6m6-2.6-1.4 2.6m6-2.6-1.4 2.6"/>',
 bolt:'<path d="m14.6 1.7-11 12h7.6l-1.8 8.6 11-12.6H13z" fill="currentColor" fill-opacity=".13"/>',
 flag:'<path d="M5 22V3m0 1c5-4.5 8 4.2 15-.2v10c-7 4.4-10-4.2-15 .2M2 22h7"/><path d="M12 7.3v4m-2-2h4"/>',
 mana:'<path d="m12 2 8 10-8 10-8-10z" fill="currentColor" fill-opacity=".18"/><path d="m12 2 2.5 10-2.5 10M4 12h10.5"/>',
 people:'<circle cx="9" cy="7" r="3.6"/><path d="M2 20v-1.5c0-7.4 14-7.4 14 0V20m.2-16A3.4 3.4 0 0 1 16 10.6M18.2 14c2.6.5 3.8 2.3 3.8 6"/>',
 wheat:'<path d="M3 21 19 5m-3 3q0-5 6-6 0 5-6 6ZM12 12Q8 8 12 4q3 4 0 8 4-3 8 0-4 4-8 0ZM7.6 16.4q-5-3-1-8 3.3 4 1 8 4-2.3 8 1-5 4-8-1Z"/>',
 shrine:'<path d="m12 2 4 6-4 6-4-6zM5.7 7.5c-1.6 5 2 8 6.3 10.6 4.3-2.6 7.9-5.6 6.3-10.6M12 18v4m-5 0h10"/>',
 deer:'<g stroke-width="1.35"><path d="M9 10C4 9 2.8 6.7 3 2m2.9 6L6 3.4M15 10c5-1 6.2-3.3 6-8m-2.9 6L18 3.4M8 13q-4 .3-6-3 4-.5 6 1.4l4-2.8 4 2.8q2-1.9 6-1.4-2 3.3-6 3l-1 4.3L12 21l-3-3.7L8 13m2 1 1 1m3-1-1 1M11 18h2"/></g>',
 sun:'<g stroke-width="1.1"><path d="M2 15a10.2 10.2 0 1 1 20 0M3 17l6-8 6 8m-2.2-3 2.8-3.4L21 17M6 17h12M7 20h10M10.5 22.5h3"/><circle cx="13.6" cy="7.3" r="1.65" fill="currentColor" stroke="none"/></g>',
 pause:'<path d="M7.7 5v14M16.3 5v14" stroke-width="3.6"/>',
 play:'<path d="M6 4.4 19 12 6 19.6Z" fill="currentColor"/>',
 fast:'<path d="m2.7 5 9 7-9 7zm10 0 9 7-9 7z" fill="currentColor"/>',
 audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a4.5 4.5 0 0 1 0 6m3-9a8.8 8.8 0 0 1 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zm13 1 5 5m0-5-5 5"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.65 2.65 0 1 1 4 2.3Q12 12.2 12 13.7m0 2.9v.1" stroke-width="1.95"/>',
 gear:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 arrow:'<path d="m9 6 6 6-6 6"/>',
 pin:'<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="6"/>'
};
export const icon=(name,cls='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke-linejoin="round" stroke-linecap="round" stroke="currentColor" stroke-width="1.65" fill="none" class="'+cls+'">'+(paths[name]||'')+'</svg>';
