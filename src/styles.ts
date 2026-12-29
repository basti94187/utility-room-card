import { css } from "lit";

export const styles = css`
  :host {
    display: block;
    --solar: #ffd54f; --import: #f06a7a; --export: #81c995; --battery: #b9a6f2; --load: #6ec6ff; --heat: #ff9f5a; --water: #4c9bff; --bad: #ff6b5e;
    --text: #eef0f4; --text-2: #c3c7cf;
  }
  ha-card {
    position: relative; overflow: hidden; background: #202124; color: var(--text); color-scheme: dark;
    border: none; border-radius: var(--urc-radius, var(--ha-card-border-radius, 12px)); font-variant-numeric: tabular-nums;
  }
  :host([panel]) ha-card { border-radius: 0; box-shadow: none; }
  .fit { position: relative; margin: 0 auto; overflow: hidden; }
  .stage { position: absolute; left: 0; top: 0; width: 1600px; height: 900px; transform-origin: 0 0; font-size: 15px; line-height: 1.4; }
  .stage > img, svg.fx, canvas { position: absolute; inset: 0; width: 1600px; height: 900px; display: block; }
  .stage > img { transition: filter 1.2s; }
  .night > img, .night .fan { filter: brightness(.78) saturate(.92); }
  .outage > img, .outage .fan { filter: brightness(.72) saturate(.9); }

  .fan { position: absolute; left: 1366.67px; top: 628.33px; width: 156.67px; height: 156.67px; background-size: 100% 100%; clip-path: circle(72px); transition: filter 1.2s; }
  .slats { position: absolute; inset: 0; --m: linear-gradient(transparent 1.5px, #000 2.4px calc(100% - 2.4px), transparent calc(100% - 1.5px)) 0 -18.19px / 100% 10.895px; -webkit-mask: var(--m); mask: var(--m); }
  .blades { position: absolute; left: -.06px; top: .61px; width: 156px; height: 156px; background-size: 100% 100%; opacity: .6; will-change: transform; }

  .fan.big { left: 41.67px; top: 561.67px; width: 206.67px; height: 206.67px; clip-path: circle(100px); }
  .big .slats { --m: linear-gradient(transparent 1.5px, #000 2.4px calc(100% - 2.4px), transparent calc(100% - 1.5px)) 0 -.06px / 100% 11.027px; }
  .big .blades { left: -.84px; top: -.4px; width: 208px; height: 208px; }
  .way { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .rise { mix-blend-mode: screen; animation: rise 3.2s ease-in infinite; }
  @keyframes rise { 0% { transform: none; opacity: 0; } 25% { opacity: .75; } 100% { transform: translateY(-200px); opacity: 0; } }

  .cable { position: absolute; left: 883.33px; top: 616.67px; width: 225px; height: 283.33px; background-size: 100% 100%; opacity: 0; transition: opacity .8s, filter 1.2s; --m: linear-gradient(90deg, transparent, #000 10px calc(100% - 10px), transparent); -webkit-mask: var(--m); mask: var(--m); }
  .cable.on { opacity: 1; }
  .night .cable { filter: brightness(.78) saturate(.92); }
  .outage .cable { filter: brightness(.72) saturate(.9); }

  /* Water station, laid over the empty wall */
  .supply { position: absolute; left: 0; top: 360px; width: 420px; height: 540px; background-size: 100% 100%; transition: filter 1.2s; --m: linear-gradient(90deg, #000 calc(100% - 30px), transparent), linear-gradient(transparent, #000 30px); -webkit-mask: var(--m); -webkit-mask-composite: source-in; mask: var(--m); mask-composite: intersect; }
  .night .supply { filter: brightness(.78) saturate(.92); }
  .outage .supply { filter: brightness(.72) saturate(.9); }

  .stage { animation: enter .35s ease-out; }
  @keyframes enter { from { opacity: 0; } }
  .stage > .car { opacity: 0; transition: opacity 1.1s; }
  .stage > .car.on { opacity: 1; }
  .breathe { animation: breathe 2.8s ease-in-out infinite; }
  @keyframes breathe { 50% { opacity: .45; } }
  .field { pointer-events: auto; text-align: left; line-height: inherit; border-radius: 10px; }
  .label > .name, .label > .value, .label > .sub { display: block; }
  .label .mid { display: block; font-size: 20px; font-weight: 450; letter-spacing: -.01em; line-height: 1.25; }
  .center { transform: translateX(-50%); text-align: center; }
  .tank small { color: #fff; }
  .parts { display: flex; }
  .parts.small { gap: 22px; margin-top: 8px; }
  .part .name, .part .value { display: block; }
  .part b { font-size: 19px; font-weight: 450; letter-spacing: -.01em; }
  .valve .name { font-size: 14.5px; line-height: 1.3; }
  .valve .part b { font-size: 15.5px; font-weight: 500; color: var(--text); letter-spacing: 0; }
  .parts.small .name { font-size: 13.5px; line-height: 1.3; }
  .bars { width: 400px; margin-top: 12px; }
  .bars i { display: block; height: 5px; margin-top: 5px; border-radius: 9px; transition: width .8s; }
  .screen { transform: translateX(-50%); font-weight: 500; }
  .mix { display: flex; gap: 3px; width: 430px; max-width: 100%; height: 7px; margin: 9px 0 7px; }
  .mix i { border-radius: 9px; }
  .phases { display: grid; grid-template-columns: 26px 190px 66px 60px; gap: 9px 12px; align-items: center; font-size: 15.5px; color: var(--text-2); margin: 8px 0 10px; }
  .phases i { height: 5px; border-radius: 9px; background: rgba(255,255,255,.13); overflow: hidden; }
  .phases u { display: block; height: 100%; border-radius: 9px; background: var(--load); transition: width .8s; }
  .phases b { font-weight: 500; color: var(--text); text-align: right; }
  .back { width: 48px; height: 48px; margin: -12px -4px -12px -12px; border-radius: 50%; display: grid; place-items: center; align-self: center; pointer-events: auto; flex: none; }
  .back svg { width: 26px; height: 26px; }

  .line { opacity: 0; transition: opacity .8s; }
  .line.on { opacity: 1; }
  .line path { fill: none; stroke-linejoin: round; }
  .halo { stroke: var(--c); stroke-width: 15; stroke-linecap: round; opacity: .3; filter: blur(9px); }
  .tube { stroke: color-mix(in srgb, var(--c) 78%, #15171b); stroke-width: 5.8; }
  .core { stroke: color-mix(in srgb, var(--c) 55%, #fff); stroke-width: 2; opacity: .42; }
  .lost { fill: none; stroke: var(--bad); stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: .1 13; }
  .bar { transition: width .8s, fill .4s; }
  .charge { animation: charge 2.4s ease-in-out infinite; }
  @keyframes charge { 0%, 55%, 100% { opacity: 1; } 22% { opacity: .45; } }
  .warmth { opacity: 0; transition: opacity 1.2s; mix-blend-mode: multiply; }
  .warmth.on { opacity: 1; }

  .label { position: absolute; white-space: nowrap; text-shadow: 0 1px 10px rgba(0,0,0,.55); pointer-events: none; }
  .right { text-align: right; }
  .name { font-size: 15.5px; color: var(--text-2); }
  .value { font-size: 38px; font-weight: 350; letter-spacing: -.02em; line-height: 1.08; }
  .value small { font-size: .48em; color: var(--text-2); letter-spacing: 0; }
  .sub { font-size: 14.5px; color: #b4b9c2; }
  .sub b { color: var(--text); font-weight: 500; }
  .bad, .sub b.bad { color: var(--bad); }

  .top { position: absolute; left: 26px; right: 26px; top: 20px; display: flex; align-items: baseline; gap: 16px; text-shadow: 0 1px 10px rgba(0,0,0,.6); pointer-events: none; }
  .top h2 { margin: 0; font-size: 23px; font-weight: 600; line-height: 1.3; }
  .top p { margin: 0; color: var(--text-2); font-size: 17px; }
  .state { margin-left: auto; font-size: 16px; display: flex; align-items: center; gap: 9px; white-space: nowrap; }
  .state i { width: 9px; height: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 10px var(--c); }

  .consumers { position: absolute; left: 692px; top: 566px; width: 214px; text-shadow: 0 1px 8px rgba(0,0,0,.6); }
  .consumers button { display: flex; justify-content: space-between; gap: 10px; width: 100%; padding: 5px 0; border-bottom: 1px solid rgba(255,255,255,.12); color: var(--text-2); font-size: 15.5px; line-height: 1.3; }
  .consumers span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
  .consumers b { font-weight: 500; color: var(--text); white-space: nowrap; }
  .consumers .idle b { color: #8b909a; }

  .ink { position: absolute; left: 1122px; top: 596px; width: 94px; color: #1a1c20; font-size: 13px; font-weight: 500; line-height: 1.25; pointer-events: none; }
  .ink div { border-left: 3px solid transparent; padding-left: 7px; min-height: 58px; }
  .ink .on { border-color: #e8651a; }
  .ink b { display: block; font-size: 20px; font-weight: 500; letter-spacing: -.02em; color: #0e1013; white-space: nowrap; }
  .ink i { display: block; font-style: normal; font-size: 11.5px; color: #8a3206; white-space: nowrap; }

  /* Values of today next to their device */
  .day { display: flex; justify-content: space-between; width: 346px; font-size: 15.5px; color: var(--text-2); }
  .day b, .meter b { color: var(--text); font-weight: 500; }
  .meter { left: 1118px; top: 262px; width: 186px; }
  .meter div + div { display: flex; justify-content: space-between; padding: 3px 0; font-size: 15.5px; line-height: 1.3; color: var(--text-2); }
  .meter div + div + div { border-top: 1px solid rgba(255,255,255,.12); }

  button { font: inherit; color: inherit; background: none; border: none; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .area { position: absolute; border-radius: 14px; }
  .back:focus-visible, .field:focus-visible, .area:focus-visible, .consumers button:focus-visible, .rows button:focus-visible { outline: 2px solid var(--battery); outline-offset: 1px; }
  @media (hover: hover) { .area:hover { background: rgba(255,255,255,.035); } .back:hover { background: rgba(255,255,255,.1); } }

  .rows { padding: 12px 16px 14px; font-size: 15px; }
  .rows button { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 44px; border-top: 1px solid rgba(255,255,255,.09); text-align: left; }
  .rows small { display: block; color: var(--text-2); font-size: 12.5px; }
  .rows b { font-weight: 500; font-size: 17px; white-space: nowrap; }

  /* Portrait stage of narrow cards */
  .stage.phone { width: 390px; height: var(--h); font-size: 12px; }
  .phone > img, .phone svg.fx, .phone canvas { width: 390px; height: var(--h); }
  .phone .fan { left: 271px; top: 692px; width: 100px; height: 100px; clip-path: circle(39px at 49.75px 48.9px); }
  .phone .slats { --m: linear-gradient(transparent .8px, #000 1.3px calc(100% - 1.3px), transparent calc(100% - .8px)) 0 -2.9px / 100% 5.893px; }
  .phone .blades { left: 7.45px; top: 6.6px; width: 84.6px; height: 84.6px; }
  .phone .fan.big { left: 17.33px; top: 676px; width: 110px; height: 110px; clip-path: circle(45.5px at 55.57px 53.07px); }
  .phone .big .slats { --m: linear-gradient(transparent .6px, #000 1.1px calc(100% - 1.1px), transparent calc(100% - .6px)) 0 -3.12px / 100% 5.04px; }
  .phone .big .blades { left: 8.22px; top: 5.72px; width: 94.7px; height: 94.7px; }
  .dry { position: absolute; left: 0; top: 590px; width: 172px; height: 215px; background-size: 100% 100%; --m: linear-gradient(90deg, #000 calc(100% - 8px), transparent), linear-gradient(transparent, #000 14px calc(100% - 8px), transparent); -webkit-mask: var(--m); -webkit-mask-composite: source-in; mask: var(--m); mask-composite: intersect; }
  .night .dry { filter: brightness(.78) saturate(.92); }
  .outage .dry { filter: brightness(.72) saturate(.9); }
  .phone .halo { stroke-width: 10; filter: blur(5px); }
  .phone .core { stroke-width: 1.2; }
  .phone .lost { stroke-width: 2.4; stroke-dasharray: .1 7; }
  .phone .rise { animation-name: rise-phone; }
  @keyframes rise-phone { 0% { transform: none; opacity: 0; } 25% { opacity: .75; } 100% { transform: translateY(-118px); opacity: 0; } }
  .phone .label { text-shadow: 0 1px 6px rgba(0,0,0,.65); }
  .phone .wrap { white-space: normal; }
  .phone .name { font-size: 12px; line-height: 15px; color: #ccd0d7; }
  .phone .name b { color: var(--text); font-weight: 500; }
  .phone .value { font-size: 25px; font-weight: 400; line-height: 1.12; }
  .phone .value small { font-size: .54em; color: #ccd0d7; }
  .phone .sub { font-size: 11.5px; line-height: 15.5px; color: #bfc4cc; }
  .phone .sub.bad, .phone .sub b.bad { color: var(--bad); }
  .phone .mid { display: block; font-size: 14.5px; line-height: 17px; margin: 2px 0 3px; }
  .phone .backup .mid { font-size: 13px; line-height: 16px; }
  .phone .pairs { font-size: 11px; line-height: 14px; color: #bfc4cc; }
  .phone .pairs b { display: block; font-size: 12.5px; font-weight: 500; margin-bottom: 5px; color: var(--text); }
  .phone .columns { display: flex; gap: 26px; }
  .phone .tank small { color: #fff; }
  .phone .on-white { color: #1a1c20; text-shadow: none; }
  .phone .on-white .name { font-size: 10px; line-height: 12px; color: inherit; }
  .phone .on-white b { font-size: 12.5px; font-weight: 500; line-height: 14px; }
  .phone .bars { margin: 0; }
  .phone .bars i { height: 4px; margin-top: 4px; }
  .phone .mix { width: 100%; height: 6px; margin: 6px 0 5px; }
  .phone .phases { grid-template-columns: 18px 1fr 46px 40px; gap: 4px 10px; font-size: 12.5px; margin: 5px 0 0; }
  .phone .screen { font-size: 11px; }
  .phone .top { left: 14px; right: 14px; top: 6px; display: grid; grid-template-columns: 1fr auto; gap: 1px 10px; align-items: center; text-shadow: 0 1px 6px rgba(0,0,0,.6); }
  .phone .top.with-back { grid-template-columns: auto 1fr auto; left: 4px; column-gap: 2px; }
  .phone .top.with-back .back { grid-row: span 2; width: 44px; height: 44px; margin: 0; }
  .phone .top h2 { font-size: 17px; line-height: 20px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .phone .top p { grid-column: 1 / -1; font-size: 12.5px; line-height: 16px; }
  .phone .top.with-back p { grid-column: 2 / -1; }
  .phone .state { font-size: 12.5px; gap: 7px; }
  .phone .state i { width: 8px; height: 8px; }
  .phone .ink { left: 174px; top: 665px; width: 60px; font-size: 9.1px; line-height: 12px; letter-spacing: -.02em; }
  .phone .ink div { border-left-width: 2px; padding-left: 3px; min-height: 41px; margin-bottom: 5px; }
  .phone .ink b { font-size: 14.5px; line-height: 17px; }
  .phone .ink i { font-size: 9px; }

  @media (prefers-reduced-motion: reduce) { .charge, .breathe, .rise, .stage { animation: none; } .rise { opacity: 0; } }
`;
