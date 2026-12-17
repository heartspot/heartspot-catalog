// ハートスポットHP トップだけが読む小さな動き（見本 v5）。外部の部品は使わない。
//  1) 最初の画面の背景：5 本の色の糸が、左の端から一針ずつ縫い進み、1 つのハートを縫い上げる
//  2) 下へ送ると、各 section が下から 12px・0.5 秒でふわっと出る（1 回きり）
//  3) 40px 以上送ったら html に on を付ける（今は見た目に使っていない）
// 動きを減らす設定・?still・IntersectionObserver が無い時は、動かさずに縫い終わった絵を出す。
(function(){
  var root=document.documentElement,
      reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,
      still=reduce||/[?&]still\b/.test(location.search)||!window.IntersectionObserver;
  root.classList.add('js-top');

  // ヘッダー：少し送ると下にごく薄い影
  function head(){root.classList.toggle('on',window.scrollY>40);}
  window.addEventListener('scroll',head,{passive:true});head();

  // 各 section：画面に入ったら .is-in（1 回きり）
  if(!still){
    root.classList.add('js-motion');
    var rv=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');rv.unobserve(e.target);}});
    },{rootMargin:'0px 0px -6% 0px'});
    document.querySelectorAll('main > section:not(.hero)').forEach(function(s){rv.observe(s);});
  }

  /*geo*/
  // 縫い目の形。W×H はキャンバス（＝ヒーロー全体）、o は置き方：
  //   cx,cy＝ハートの中心 / hh＝ハートの高さ / y0〜y1＝糸が入ってくる帯 / w＝糸の太さ / af＝道のりにかける時間の割合
  // 同じ形の止まった SVG（JS が無い時）もこの式から作っている。
  // 糸：[始まり, 終わり（輪郭の長さの割合・0=上のくぼみから時計回り）, 入る高さ(帯の比), 縫う秒, 遅れ秒, 色, 入り方]
  function geo(W,H,o){
    var N=720,i,t,q=[],a=[],c=[0],lo=1e9,hi=-1e9,PI=Math.PI,U=o.y1-o.y0;
    for(i=0;i<=N;i++){
      t=i/N*2*PI;
      var x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
      q.push([x,y]);if(y<lo)lo=y;if(y>hi)hi=y;
    }
    var s=o.hh/(hi-lo),ox=o.cx,oy=o.cy+(hi+lo)/2*s;
    for(i=0;i<=N;i++){a.push([ox+q[i][0]*s,oy-q[i][1]*s]);if(i)c.push(c[i-1]+Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]));}
    var Lh=c[N],uR=c[N/4]/Lh,uL=c[3*N/4]/Lh,top=oy-hi*s,bot=oy-lo*s,g=4/Lh,third=(uL-uR)/3,ylo=o.y0+.04*U,yhi=o.y1-.06*U;
    function pt(u){
      u-=Math.floor(u);var d=u*Lh,j=1;
      while(j<N&&c[j]<d)j++;
      var f=(d-c[j-1])/((c[j]-c[j-1])||1);
      return [a[j-1][0]+(a[j][0]-a[j-1][0])*f,a[j-1][1]+(a[j][1]-a[j-1][1])*f];
    }
    function unit(v){var l=Math.hypot(v[0],v[1])||1;return [v[0]/l,v[1]/l];}
    var T=[
      // 上のくぼみ→右の山→右の端（いちばん上から入り、左の山を越えてくぼみへ下りる）
      [1,1+uR,.09,6.6,0,'#E58C9C','dip'],
      // 左の端→左の山→上のくぼみ（まっすぐ左から入る）
      [uL+g,1,.27,5,.5,'#7FA7C9','h'],
      // 左の端→左下（まっすぐ左から入る）
      [uL-g,uL-third,.45,5.6,.25,'#8C6BB1','h'],
      // 左下→下の先の右（糸の向きのまま入る）
      [uL-third,uL-2*third,.66,4.6,.8,'#A9543F','t'],
      // 下の先の右→右の端（いちばん下から入り、下の先の下をくぐる）
      [uL-2*third,uR,.89,7,.15,'#5FA585','under']
    ];
    var th=T.map(function(d){
      var u0=d[0],u1=d[1],dir=u1>u0?1:-1,P=pt(u0),P2=pt(u0+dir*.002),tg=unit([P2[0]-P[0],P2[1]-P[1]]);
      var E=[-4,o.y0+d[2]*U],dx=P[0]-E[0],C1,C2;
      if(d[6]==='dip'){C1=[P[0]-.07*U,Math.max(ylo,Math.min(E[1],top-.15*U))];C2=[P[0]-.005*U,Math.max(ylo,P[1]-.24*U)];}
      else if(d[6]==='under'){C1=[E[0]+dx*.5,Math.min(yhi,Math.max(E[1],bot+.1*U))];C2=[P[0],Math.min(yhi,P[1]+.24*U)];}
      else if(d[6]==='t'){C1=[E[0]+dx*.4,E[1]];C2=[P[0]-tg[0]*.14*U,P[1]-tg[1]*.14*U];}
      else{C1=[E[0]+dx*.42,E[1]];C2=[P[0]-Math.min(dx*.3,.2*U),P[1]];}
      // 下書きの曲線（ベジェ）を細かく取り、ゆるい波を足す（両端では波 0）
      var M=160,bz=[],bc=[0],k,r;
      for(k=0;k<=M;k++){
        r=k/M;var m=1-r;
        bz.push([m*m*m*E[0]+3*m*m*r*C1[0]+3*m*r*r*C2[0]+r*r*r*P[0],m*m*m*E[1]+3*m*m*r*C1[1]+3*m*r*r*C2[1]+r*r*r*P[1]]);
        if(k)bc.push(bc[k-1]+Math.hypot(bz[k][0]-bz[k-1][0],bz[k][1]-bz[k-1][1]));
      }
      var BL=bc[M],amp=.028*U,cyc=Math.max(1,Math.round(BL/(.55*U)*2)/2),ph=d[2]*7,p=[];
      for(k=0;k<=M;k++){
        var k0=Math.max(0,k-1),k1=Math.min(M,k+1),n=unit([-(bz[k1][1]-bz[k0][1]),bz[k1][0]-bz[k0][0]]),f=bc[k]/BL,e=Math.sin(PI*f);
        var w=amp*Math.sin(2*PI*cyc*f+ph)*e*e;
        p.push([bz[k][0]+n[0]*w,bz[k][1]+n[1]*w]);
      }
      // そのまま自分の区間の輪郭を縫う
      var n2=Math.max(2,Math.ceil(Math.abs(u1-u0)*Lh/3));
      for(k=1;k<=n2;k++)p.push(pt(u0+(u1-u0)*k/n2));
      var cc=[0];for(k=1;k<p.length;k++)cc.push(cc[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));
      // 時間の割りふり：道のり（文の後ろ）は速く、ハートの輪郭はゆっくり。境目の手前でなめらかに減速
      var A=cc[M],arcL=cc[cc.length-1]-A,wa=Math.min(1,o.af/(1-o.af)*arcL/A),R=Math.min(160,.3*A),wc=[0];
      for(k=1;k<p.length;k++){
        var sm=(cc[k-1]+cc[k])/2,wt=1;
        if(sm<A){var z=(sm-(A-R))/R;z=z<0?0:z>1?1:z;wt=wa+(1-wa)*z*z*(3-2*z);}
        wc.push(wc[k-1]+wt*(cc[k]-cc[k-1]));
      }
      return {p:p,wc:wc,wl:wc[wc.length-1],dur:d[3],delay:d[4],col:d[5]};
    });
    var far=0;a.forEach(function(v){far=Math.max(far,Math.hypot(v[0]-ox,v[1]-(top+bot)/2));});
    return {heart:a,th:th,cx:ox,cy:(top+bot)/2,far:far,w:o.w};
  }
  // 置き方：PC（960px 以上）はハートを右（横 73%・縦の真ん中・高さ 6 割）、それ以下は上の帯の真ん中
  function lay(W,H){
    if(window.matchMedia&&matchMedia('(min-width:960px)').matches)return {cx:.73*W,cy:H/2,hh:.6*H,y0:0,y1:H,w:3,af:.35};
    return {cx:W/2,cy:125,hh:180,y0:0,y1:245,w:2.4,af:.45};
  }
  /*/geo*/

  // トップ：色の糸が一針ずつハートを縫い上げる
  function stitch(cv){
    var cx=cv.getContext&&cv.getContext('2d'),art=cv.parentNode,G,W,H,d,raf=0,last=0,el=0,done=false,io;
    if(!cx)return;
    var FILL=.8,END=0;
    function ease(v){v=v<0?0:v>1?1:v;return .6*v+.4*(.5-.5*Math.cos(Math.PI*v));}
    function size(){
      var r=cv.getBoundingClientRect();d=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;
      cv.width=Math.round(W*d);cv.height=Math.round(H*d);G=geo(W,H,lay(W,H));
      END=0;G.th.forEach(function(t){END=Math.max(END,t.delay+t.dur);});
    }
    function draw(sec){
      cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,H);
      var k=(sec-END)/FILL;
      if(k>0){                                   // 縫い終わったら、ハートの中にごく薄い桃色がふわっと広がる
        k=k>1?1:k;var e=1-(1-k)*(1-k),R=G.far*1.15*e;
        cx.save();cx.beginPath();G.heart.forEach(function(v,i){i?cx.lineTo(v[0],v[1]):cx.moveTo(v[0],v[1]);});cx.closePath();cx.clip();
        if(R>.5){
          var gr=cx.createRadialGradient(G.cx,G.cy,0,G.cx,G.cy,R);
          gr.addColorStop(0,'rgba(229,140,156,.10)');gr.addColorStop(k<1?.8:1,'rgba(229,140,156,.10)');gr.addColorStop(1,k<1?'rgba(229,140,156,0)':'rgba(229,140,156,.10)');
          cx.fillStyle=gr;cx.fillRect(0,0,W,H);
        }
        cx.restore();
      }
      cx.lineCap='round';cx.lineJoin='round';cx.lineWidth=G.w;cx.setLineDash([9-G.w,6+G.w]);
      G.th.forEach(function(t){
        var v=(sec-t.delay)/t.dur;if(v<=0)return;
        var L=ease(v)*t.wl,p=t.p,c=t.wc,i=1,hx,hy,nx=1,ny=0;
        cx.strokeStyle=t.col;cx.beginPath();cx.moveTo(p[0][0],p[0][1]);
        while(i<p.length&&c[i]<=L){cx.lineTo(p[i][0],p[i][1]);i++;}
        if(i<p.length){
          var f=(L-c[i-1])/((c[i]-c[i-1])||1);nx=p[i][0]-p[i-1][0];ny=p[i][1]-p[i-1][1];
          hx=p[i-1][0]+nx*f;hy=p[i-1][1]+ny*f;cx.lineTo(hx,hy);
        }
        cx.stroke();
        if(v<1&&i<p.length){                       // 進んでいる先に、短い銀色の針（縫い終わったら消す）
          var l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
          cx.save();cx.setLineDash([]);cx.strokeStyle='#B9B4AA';cx.lineWidth=1.6;
          cx.beginPath();cx.moveTo(hx-nx*2,hy-ny*2);cx.lineTo(hx+nx*12,hy+ny*12);cx.stroke();cx.restore();
        }
      });
    }
    function frame(now){
      raf=requestAnimationFrame(frame);
      if(last&&now-last<33)return;                // 30fps に抑える
      el+=last?Math.min(now-last,100):33;last=now;   // 最初の 1 枚から一針目を出す
      var sec=el/1000;
      if(sec>=END+FILL){finish();return;}
      draw(sec);
    }
    function finish(){                             // 縫い終わり：完成の絵を描いて、描き直しを止める
      if(raf)cancelAnimationFrame(raf);raf=0;done=true;draw(1e4);
      if(io)io.disconnect();
    }
    function on(){if(raf||done)return;last=0;raf=requestAnimationFrame(frame);}
    function off(){if(raf)cancelAnimationFrame(raf);raf=0;}
    size();art.classList.add('run');
    if(still){done=true;draw(1e4);}
    else{
      draw(0);
      io=new IntersectionObserver(function(es){es[es.length-1].isIntersecting?on():off();});
      io.observe(cv);
    }
    window.addEventListener('resize',function(){
      var r=cv.getBoundingClientRect();if(r.width===W&&r.height===H)return;
      size();draw(done?1e4:el/1000);
    });
  }
  var cv=document.querySelector('canvas[data-stitch]');if(cv)stitch(cv);
})();
