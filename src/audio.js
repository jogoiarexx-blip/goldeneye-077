    /**
     * =========================================================================
     * 1. SISTEMA DE ÁUDIO PROCEDURAL (WEB AUDIO API)
     * Gera efeitos sonoros de tiro, silenciador, alarme, recarga e trilha
     * dinâmica de espionagem sem depender de arquivos externos.
     * =========================================================================
     */
    class ProceduralAudio {
      constructor() {
        this.ctx = null;
        this.voices = 0;
        this.levels = {effects:90, music:65, ambience:60};
        this.channels = {};
        for (const key of Object.keys(this.levels)) {
          try {
            const raw = localStorage.getItem('ge077_volume_'+key);
            if (raw && /^\d{1,3}$/.test(raw) && Number(raw)<=100) this.levels[key]=Number(raw);
          } catch { /* Preferências locais opcionais. */ }
        }
        this.enabled = true;
        this.musicInterval = null;
        this.combatIntensity = false;
      }

      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          try { this.ctx = new AudioCtx(); } catch { return; }
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
      }

      toggle() {
        this.enabled = !this.enabled;
        if (this.master) this.master.gain.setTargetAtTime(this.enabled ? .84 : 0, this.ctx.currentTime, .004);
        if (!this.enabled) this.stopMissionAudio();
        return this.enabled;
      }

      setVolume(key, value) {
        if (!Object.hasOwn(this.levels,key) || !Number.isFinite(value)) return;
        const level = Math.max(0,Math.min(100,Math.round(value)));
        this.levels[key]=level;
        this.channels[key]?.gain.setTargetAtTime(level/100,this.ctx.currentTime,.012);
        try { localStorage.setItem('ge077_volume_'+key,String(level)); } catch {}
      }

      // Um único compressor para rajadas simultâneas e para a trilha existente.
      output(key='effects') {
        const c = this.ctx;
        if (!this.master) {
          this.master = c.createGain();
          this.master.gain.value = .84;
          this.master.connect(c.destination);
          this.bus = c.createDynamicsCompressor();
          this.bus.threshold.value = -14;
          this.bus.knee.value = 10;
          this.bus.ratio.value = 8;
          this.bus.attack.value = .002;
          this.bus.release.value = .16;
          this.bus.connect(this.master);
        }
        if (!this.channels[key]) {
          const channel=c.createGain();
          channel.gain.value=this.levels[key]/100;
          channel.connect(this.bus);
          this.channels[key]=channel;
        }
        return this.channels[key];
      }

      // Panorama em relação à câmera. O eixo local direito gira junto com o jogador.
      spatial(pos) {
        const p = this.listener;
        if (!p || !pos) return {pan:0, level:1};
        const x = pos.x-p.pos.x, z = pos.z-p.pos.z, d = Math.hypot(x,z);
        return {pan:.88*(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/Math.max(1,d),
          level:1/(1+d*.055)};
      }

      // Um ruído compartilhado com pontos de partida diferentes evita repetição em rajadas.
      voice(type, hz, end, volume, duration, delay=0, pan=0) {
        const c=this.ctx;
        if (!this.enabled || !c || c.state==='closed' || this.voices>=56) return;
        const at=c.currentTime+delay, until=at+duration;
        const noise=type.endsWith('pass');
        const src=noise?c.createBufferSource():c.createOscillator();
        const filter=noise?c.createBiquadFilter():null;
        const env=c.createGain();
        if(noise) {
          if(!this.noise) {
            this.noise=c.createBuffer(1,Math.ceil(c.sampleRate*1.3),c.sampleRate);
            const data=this.noise.getChannelData(0);
            for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
          }
          src.buffer=this.noise;
          filter.type=type;
          src.connect(filter);
        } else src.type=type;
        const sound=filter||src;
        sound.frequency.setValueAtTime(hz,at);
        sound.frequency.exponentialRampToValueAtTime(end,until);
        env.gain.setValueAtTime(0,at);
        env.gain.linearRampToValueAtTime(volume,at+.002);
        env.gain.exponentialRampToValueAtTime(.0001,until);
        sound.connect(env);
        const stereo=pan && c.createStereoPanner ? c.createStereoPanner() : null;
        if(stereo) {
          stereo.pan.value=pan;
          env.connect(stereo);
        }
        (stereo||env).connect(this.output());
        this.voices++;
        src.onended=()=>{
          this.voices--;
          src.disconnect();filter?.disconnect();env.disconnect();stereo?.disconnect();
        };
        if(noise) src.start(at,Math.random()*.32);
        else src.start(at);
        src.stop(until);
      }

      playShot(silenced, weapon, pos) {
        if (!this.enabled || !this.ctx) return;
        const pitch=.96+Math.random()*.08;
        if(pos) {
          const {level,pan}=this.spatial(pos);
          this.voice('lowpass',5400*level*pitch,480,.55*level,.21,0,pan);
          this.voice('triangle',168*pitch,54,.20*level,.17,0,pan);
          return;
        }
        const cannon=weapon==='tank', rifle=weapon==='sniper';
        const length=cannon ? .48:rifle ? .29:silenced ? .105:.19;
        this.voice('lowpass',(cannon?3800:rifle?2800:silenced?1550:7300)*pitch,
          380,cannon ? .84:rifle ? .48:silenced ? .31:.68,length);
        this.voice('sine',(cannon?125:rifle?210:silenced?356:190)*pitch,
          cannon?31:rifle?53:silenced?92:56,cannon ? .49:silenced ? .2:.32,length);
        this.voice('triangle',1150*pitch,280,.066,.042,rifle ? .13:.037,.16);
        if(cannon||rifle) this.voice('sine',96,43,.14,.38,.056);
      }

      playLatch() {
        this.voice('bandpass',3900,1700,.4,.065);
        this.voice('triangle',870,310,.07,.05,.023);
      }

      playReload() {
        this.voice('bandpass',2500,680,.35,.115);
        this.voice('lowpass',1250,400,.27,.13,.105);
        this.voice('triangle',460,119,.09,.064,.12);
      }

      playBlast(pos) {
        if(!this.enabled||!this.ctx)return;
        const at=this.ctx.currentTime;
        if(at-(this.lastBlast??-1)<.09)return;
        this.lastBlast=at;
        const {level,pan}=this.spatial(pos);
        const gain=Math.sqrt(level);
        this.voice('lowpass',4500,105,.9*gain,.9,0,pan);
        this.voice('sine',146,32,.47*gain,.64,0,pan);
        this.voice('lowpass',960,90,.64*gain,.79,.105,pan);
      }

      playImpact(metal,pos) {
        const {level,pan}=this.spatial(pos);
        this.voice('bandpass',metal?5200:2100,700,.43*level,.14,.024,pan);
        if(metal) this.voice('sine',2180,1960,.105*level,.25,.026,pan);
      }

      playStep(mission,crouched) {
        if(!this.enabled||!this.ctx)return;
        const snow=mission==='surface1'||mission==='surface2';
        const steel=mission==='frigate'||mission==='silo';
        const gain=crouched ? .38:1;
        this.foot=-(this.foot||.1);
        this.voice('lowpass',snow?3600:steel?1950:1050,310,
          .155*gain,snow ? .24:.14,0,this.foot);
        this.voice('sine',steel?265:135,63,.066*gain,.105,.007,this.foot);
        if(steel) this.voice('sine',820,790,.024*gain,.18,.012,this.foot);
      }

      playGadgetBeep(success=true) {
        this.voice('sine',success?880:240,success?920:180,.064,.12);
        this.voice('sine',success?1320:180,success?1320:145,.054,.135,.075);
      }

      playAlarmPulse() {
        if(!this.enabled||!this.ctx)return;
        const now=this.ctx.currentTime;
        if(now-(this.lastAlarm??-1)<.32)return;
        this.lastAlarm=now;
        this.voice('triangle',520,930,.12,.29);
        this.voice('triangle',850,440,.105,.36,.15);
      }

      playHitPlayer() {
        this.voice('lowpass',1350,280,.43,.16);
        this.voice('sine',130,42,.25,.19);
      }

      // Duas faixas de ruído estéreo e uma vibração mecânica opcional.
      // As oscilações lentas movem os filtros sem depender da taxa de quadros.
      startAmbience(id) {
        this.stopAmbience();
        const c=this.ctx;
        if (!this.enabled || !c || c.state==='closed') return;
        // Grave, detalhe, frequência da modulação, motor e ganho.
        const profile={
          dam:      [240,1700,.135, 0,.139], // água corrente
          facility: [175, 820,.083,98,.088], // exaustores
          runway:   [125, 580,.058,71,.132], // turbinas distantes
          surface1: [340,1270,.127, 0,.108], // vento na neve
          bunker1:  [140, 430,.062,119,.075],
          silo:     [205,1110,.174,82,.107],
          frigate:  [155,1460,.222,58,.147], // mar e máquinas
          surface2: [480,2080,.192, 0,.114],
          bunker2:  [108, 710,.095,91,.086],
          statue:   [275, 965,.074, 0,.093]
        }[id];
        if (!profile) return;
        const [low,high,rate,motor,level]=profile;
        if (!this.airBuffer) {
          this.airBuffer=c.createBuffer(2,64000,16000);
          for (let ch=0;ch<2;ch++) {
            const data=this.airBuffer.getChannelData(ch);
            for (let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
          }
        }
        const noise=c.createBufferSource(), mix=c.createGain();
        noise.buffer=this.airBuffer;
        noise.loop=true;
        const sources=[noise], nodes=[mix];
        for (const [freq,amount,speed] of [[low,1,rate],[high,.24,rate*.61]]) {
          const band=c.createBiquadFilter(), gain=c.createGain();
          band.type='bandpass';
          band.frequency.value=freq;
          band.Q.value=motor?1.2:1.9;
          gain.gain.value=amount;
          noise.connect(band).connect(gain).connect(mix);
          const gust=c.createOscillator(), depth=c.createGain();
          gust.frequency.value=speed;
          depth.gain.value=freq*(motor ? .16 : .45);
          gust.connect(depth).connect(band.frequency);
          sources.push(gust);
          nodes.push(depth,band,gain);
        }
        if (motor) {
          const hum=c.createOscillator(), gain=c.createGain();
          hum.type='triangle';
          hum.frequency.value=motor;
          gain.gain.value=.092;
          hum.connect(gain).connect(mix);
          sources.push(hum);
          nodes.push(gain);
        }
        mix.gain.value=0;
        mix.connect(this.output('ambience'));
        noise.onended=()=>{for (const node of [...sources,...nodes]) node.disconnect()};
        for (const source of sources) source.start();
        this.ambience={id,sources,mix,level};
        this.setAmbientCombat(this.combatIntensity);
      }

      setAmbientCombat(alerted) {
        const a=this.ambience;
        if (!a || a.alerted===alerted) return;
        a.alerted=alerted;
        a.mix.gain.setTargetAtTime(a.level*(alerted ? .38 : 1),this.ctx.currentTime,alerted ? .07 : .38);
      }

      stopAmbience() {
        const a=this.ambience;
        if (!a) return;
        this.ambience=null;
        const now=this.ctx.currentTime;
        a.mix.gain.setTargetAtTime(0,now,.008);
        for (const source of a.sources) source.stop(now+.05);
      }

      startMissionAudio(id) {
        this.stopMissionAudio();
        if (!this.enabled || !this.ctx) return;
        this.startAmbience(id);
        let step = 0;
        const bassStealth = [110, 110, 116.54, 110, 130.81, 123.47, 110, 98];
        const bassCombat = [110, 146.83, 130.81, 164.81, 110, 146.83, 174.61, 164.81];

        this.musicInterval = setInterval(() => {
          if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
          const now = this.ctx.currentTime;
          const notes = this.combatIntensity ? bassCombat : bassStealth;
          const freq = notes[step % notes.length];
          step++;

          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = this.combatIntensity ? 'sawtooth' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          gain.gain.setValueAtTime(this.combatIntensity ? 0.055 : 0.035, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

          osc.connect(gain);
          gain.connect(this.output('music'));
          osc.start(now);
          osc.stop(now + 0.25);
        }, 280);
      }

      stopMissionAudio() {
        this.stopAmbience();
        if (this.musicInterval) {
          clearInterval(this.musicInterval);
          this.musicInterval = null;
        }
      }
    }

    /**
     * =========================================================================
     * 2. CONFIGURAÇÃO DE MISSÕES E DIFICULDADES (GDD SEÇÕES 7.01 & 7.02)
     * =========================================================================
     */
