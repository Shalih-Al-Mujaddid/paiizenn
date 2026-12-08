'use client'

/**
 * Original PAIIZENN thank-you mascots.
 * The characters are original rounded robot mascots, not recreations of third-party characters.
 */
export default function ThankYouAnimation() {
  return (
    <div className="pz-thanks-scene" role="img" aria-label="Dua maskot PAIIZENN berjalan, melambaikan tangan, membungkuk, lalu memberi jempol sebagai ucapan terima kasih">
      <div className="pz-scene-glow" />
      <div className="pz-scene-stars" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i></div>
      <div className="pz-mascot pz-mascot-blue">
        <div className="pz-shadow" />
        <div className="pz-character">
          <div className="pz-head">
            <span className="pz-antenna" />
            <span className="pz-eye pz-eye-left" /><span className="pz-eye pz-eye-right" />
            <span className="pz-cheek" /><span className="pz-smile" />
          </div>
          <div className="pz-neck" />
          <div className="pz-body"><span className="pz-chest-mark">P</span><span className="pz-belly-light" /></div>
          <div className="pz-arm pz-arm-left"><span className="pz-hand" /></div>
          <div className="pz-arm pz-arm-right"><span className="pz-hand pz-hand-wave" /></div>
          <div className="pz-leg pz-leg-left"><span className="pz-foot" /></div>
          <div className="pz-leg pz-leg-right"><span className="pz-foot" /></div>
        </div>
        <span className="pz-name">ZEN</span>
      </div>
      <div className="pz-mascot pz-mascot-dark">
        <div className="pz-shadow" />
        <div className="pz-character">
          <div className="pz-head">
            <span className="pz-antenna" />
            <span className="pz-eye pz-eye-left" /><span className="pz-eye pz-eye-right" />
            <span className="pz-cheek" /><span className="pz-smile" />
          </div>
          <div className="pz-neck" />
          <div className="pz-body"><span className="pz-chest-mark">✦</span><span className="pz-belly-light" /></div>
          <div className="pz-arm pz-arm-left"><span className="pz-hand" /></div>
          <div className="pz-arm pz-arm-right"><span className="pz-hand pz-hand-wave" /></div>
          <div className="pz-leg pz-leg-left"><span className="pz-foot" /></div>
          <div className="pz-leg pz-leg-right"><span className="pz-foot" /></div>
        </div>
        <span className="pz-name">NOVA</span>
      </div>
      <div className="pz-scene-caption"><span>💙</span> TERIMA KASIH <span>🖤</span></div>
      <style jsx global>{`
        .pz-thanks-scene{position:relative;isolation:isolate;display:flex;align-items:flex-end;justify-content:center;gap:clamp(8px,5vw,52px);width:100%;height:clamp(270px,42vw,390px);max-width:680px;margin:0 auto 14px;overflow:hidden;border:1px solid rgba(96,165,250,.2);border-radius:28px;background:radial-gradient(ellipse at 50% 78%,rgba(20,90,180,.28),transparent 48%),linear-gradient(145deg,#07152e 0%,#090d1e 55%,#160d20 100%);box-shadow:inset 0 0 55px rgba(25,110,255,.12),0 20px 55px rgba(0,0,0,.25)}
        .pz-scene-glow{position:absolute;inset:12% 20% 8%;border-radius:50%;background:linear-gradient(90deg,rgba(0,140,255,.22),rgba(255,45,90,.17));filter:blur(35px);animation:pz-glow 3s ease-in-out infinite}
        .pz-scene-stars{position:absolute;inset:0;color:#a8ddff;font-size:25px;text-shadow:0 0 15px #38bdf8}
        .pz-scene-stars i{position:absolute;font-style:normal;animation:pz-twinkle 2.2s ease-in-out infinite}
        .pz-scene-stars i:nth-child(1){left:13%;top:18%}.pz-scene-stars i:nth-child(2){left:43%;top:9%;animation-delay:.5s}.pz-scene-stars i:nth-child(3){right:13%;top:20%;animation-delay:1s}.pz-scene-stars i:nth-child(4){right:35%;top:48%;animation-delay:1.4s}
        .pz-mascot{position:relative;z-index:2;width:clamp(112px,23%,170px);height:83%;display:flex;align-items:flex-end;justify-content:center;animation:pz-enter .9s cubic-bezier(.2,.8,.2,1) both}
        .pz-mascot-blue{--fur:#168bff;--fur2:#0750b8;--edge:#9bdcff;--glow:rgba(0,145,255,.55);animation-delay:.15s}
        .pz-mascot-dark{--fur:#202b40;--fur2:#080d18;--edge:#ff6075;--glow:rgba(255,35,75,.45);animation-delay:.55s}
        .pz-character{position:relative;width:100%;height:88%;transform-origin:50% 90%;animation:pz-bow 9s ease-in-out 1.6s both}
        .pz-head{position:absolute;z-index:5;left:17%;top:4%;width:66%;height:36%;border:4px solid var(--edge);border-radius:42% 42% 38% 38%;background:radial-gradient(circle at 32% 22%,rgba(255,255,255,.55),transparent 23%),linear-gradient(145deg,var(--fur),var(--fur2));box-shadow:0 8px 22px var(--glow),inset -8px -9px 0 rgba(0,0,0,.16)}
        .pz-antenna{position:absolute;left:44%;top:-17%;width:12%;height:24%;border-radius:12px;background:var(--edge);transform:rotate(8deg)}
        .pz-eye{position:absolute;top:35%;width:17%;height:25%;border-radius:50%;background:#f8fbff;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}
        .pz-eye:after{content:"";position:absolute;left:35%;top:25%;width:42%;height:55%;border-radius:50%;background:#10203b}
        .pz-eye-left{left:25%}.pz-eye-right{right:25%}
        .pz-cheek{position:absolute;left:39%;bottom:20%;width:23%;height:12%;border-radius:50%;background:rgba(255,255,255,.25)}
        .pz-smile{position:absolute;left:39%;bottom:13%;width:23%;height:9%;border-bottom:3px solid #fff;border-radius:0 0 50% 50%}
        .pz-neck{position:absolute;z-index:3;left:42%;top:37%;width:16%;height:8%;border-radius:8px;background:var(--fur2)}
        .pz-body{position:absolute;z-index:3;left:22%;top:42%;width:56%;height:34%;border:4px solid var(--edge);border-radius:28px 28px 24px 24px;background:linear-gradient(145deg,var(--fur),var(--fur2));box-shadow:inset -8px -8px 0 rgba(0,0,0,.15),0 8px 18px var(--glow)}
        .pz-chest-mark{position:absolute;left:35%;top:20%;font-size:clamp(15px,3vw,25px);font-weight:1000;color:#fff;text-shadow:0 0 10px var(--edge)}
        .pz-belly-light{position:absolute;left:24%;bottom:13%;width:52%;height:23%;border-radius:50%;background:rgba(255,255,255,.18)}
        .pz-arm{position:absolute;z-index:4;top:46%;width:19%;height:29%;border:4px solid var(--edge);border-radius:24px;background:linear-gradient(145deg,var(--fur),var(--fur2));transform-origin:50% 12%}
        .pz-arm-left{left:8%;transform:rotate(24deg);animation:pz-arm-left 9s ease-in-out 1.6s both}
        .pz-arm-right{right:8%;transform:rotate(-24deg);animation:pz-wave 9s ease-in-out 1.6s both}
        .pz-hand{position:absolute;bottom:-14%;left:5%;width:95%;height:29%;border:3px solid #e5f2ff;border-radius:45%;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,.2)}
        .pz-hand-wave{height:36%;border-radius:45% 45% 38% 38%}
        .pz-leg{position:absolute;z-index:2;top:72%;width:22%;height:21%;border:4px solid var(--edge);border-radius:15px;background:linear-gradient(145deg,var(--fur),var(--fur2));transform-origin:50% 10%}
        .pz-leg-left{left:25%;animation:pz-walk-left 1s ease-in-out .1s 2,pz-leg-settle 9s ease-in-out 1.6s both}
        .pz-leg-right{right:25%;animation:pz-walk-right 1s ease-in-out .1s 2,pz-leg-settle 9s ease-in-out 1.6s both}
        .pz-foot{position:absolute;bottom:-7%;left:-24%;width:145%;height:34%;border-radius:14px 18px 12px 12px;background:linear-gradient(90deg,#f8fbff,#9eb6d6);box-shadow:0 5px 8px rgba(0,0,0,.25)}
        .pz-shadow{position:absolute;bottom:1%;width:100%;height:10%;border-radius:50%;background:var(--glow);filter:blur(13px);animation:pz-shadow 2.5s ease-in-out infinite}
        .pz-name{position:absolute;bottom:-1%;font-size:10px;font-weight:900;letter-spacing:.24em;color:#dbeafe;text-shadow:0 0 12px var(--glow)}
        .pz-scene-caption{position:absolute;z-index:6;top:8%;left:50%;transform:translateX(-50%);white-space:nowrap;color:#fff;font-size:clamp(11px,2vw,17px);font-weight:1000;letter-spacing:.16em;text-shadow:0 0 18px #38bdf8}
        .pz-scene-caption span{margin:0 7px}
        @keyframes pz-enter{0%{opacity:0;transform:translateY(90px) scale(.65)}65%{opacity:1;transform:translateY(-12px) scale(1.06)}100%{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes pz-walk-left{0%,100%{transform:rotate(0)}25%,75%{transform:rotate(24deg)}50%{transform:rotate(-18deg)}}
        @keyframes pz-walk-right{0%,100%{transform:rotate(0)}25%,75%{transform:rotate(-20deg)}50%{transform:rotate(20deg)}}
        @keyframes pz-leg-settle{0%,100%{translate:0 0}20%{translate:0 -4px}45%{translate:0 2px}65%{translate:0 -2px}}
        @keyframes pz-arm-left{0%,18%{transform:rotate(24deg)}32%,46%{transform:rotate(42deg)}58%,100%{transform:rotate(24deg)}}
        @keyframes pz-wave{0%,16%{transform:rotate(-24deg)}24%,50%{transform:rotate(-145deg)}54%,100%{transform:rotate(-24deg)}}
        @keyframes pz-bow{0%,48%,100%{transform:rotate(0)}58%,70%{transform:rotate(13deg)}78%{transform:rotate(-3deg)}}
        @keyframes pz-shadow{0%,100%{transform:scale(.85);opacity:.55}50%{transform:scale(1.08);opacity:1}}
        @keyframes pz-glow{0%,100%{opacity:.65;transform:scale(.92)}50%{opacity:1;transform:scale(1.08)}}
        @keyframes pz-twinkle{0%,100%{opacity:.35;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}
        @media(max-width:480px){.pz-thanks-scene{height:280px;gap:5px}.pz-mascot{width:31%;height:78%}.pz-character{height:88%}.pz-scene-caption{top:7%}}
        @media(prefers-reduced-motion:reduce){.pz-mascot,.pz-character,.pz-arm,.pz-leg,.pz-shadow,.pz-scene-glow,.pz-scene-stars i{animation:none!important}}
      `}</style>
    </div>
  )
}
