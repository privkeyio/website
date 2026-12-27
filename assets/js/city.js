'use strict';

// Draws a slow green liquid with the skyline photo refracted through it.
// Without WebGL the hero keeps the plain CSS photo.
(() => {
    const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
    const FRAGMENT = `
        precision highp float;
        uniform sampler2D photo;
        uniform vec2 size, pointer, origin;
        uniform float time, pulse, power, fold;

        float hash(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        // Height of the liquid. Each pass folds the surface over itself at a finer scale.
        float surface(vec2 p) {
            float t = time * .16;
            for (float i = 1.; i < 5.; i++) {
                p += .62 / i * cos(i * 1.35 * p.yx + vec2(t, t * .8 + 1.7) * (.6 + .4 * i));
            }
            return .5 + .5 * sin(p.x * 2.3 + p.y * 1.7);
        }

        vec3 venom(float h) {
            vec3 c = mix(vec3(.004, .031, .024), vec3(.051, .384, .212), smoothstep(.1, .45, h));
            c = mix(c, vec3(.106, .671, .337), smoothstep(.4, .72, h));
            c = mix(c, vec3(.357, .933, .475), smoothstep(.7, .93, h));
            return mix(c, vec3(.906, .973, .867), smoothstep(.95, 1., h) * .55);
        }

        void main() {
            vec2 screen = gl_FragCoord.xy / size;
            float aspect = size.x / size.y;
            float wide = smoothstep(1., 1.3, aspect);
            vec2 square = vec2(aspect, 1.);

            // The pulse sent out from the keys on a valid signature.
            vec2 away = (screen - origin) * square;
            float reach = length(away) - pulse * .95;
            float ring = exp(-reach * reach * 40.) * exp(-max(pulse, 0.) * .6) * step(0., pulse) * power;

            vec2 p = (screen - .5) * square * mix(2.4, 1.5, wide) + pointer * .08;
            p -= away / max(length(away), .001) * ring * .22;
            float h = surface(p), e = .012;
            vec2 slope = vec2(surface(p + vec2(e, 0.)) - h, surface(p + vec2(0., e)) - h) / e;
            vec3 normal = normalize(vec3(-slope * .7, 1.));

            vec2 cover = aspect > 1.6667 ? vec2(1., 1.6667 / aspect) : vec2(aspect / 1.6667, 1.);
            float city = texture2D(photo, (screen - .5) * cover * .9 + .5 + normal.xy * .035).r;

            // The liquid sinks into the dark behind the headline and toward the page below.
            float side = smoothstep(.49, .8, screen.x + .04 * sin(screen.y * 4. + time * .1));
            float below = 1. - smoothstep(fold - .12, fold + .12, screen.y);
            float depth = mix(mix(.22, .86, below), mix(.12, 1., side), wide) * smoothstep(0., .36, screen.y);
            h *= depth;

            vec3 color = venom(h);
            color = mix(color, vec3(.05, .55, .47), smoothstep(.1, .5, normal.x) * .3 * smoothstep(.2, .6, h));
            color = mix(color, vec3(.78, .95, .36), smoothstep(.1, .6, -normal.x) * .4 * smoothstep(.55, .85, h));
            color += vec3(.3, .42, .35) * city * (1. - smoothstep(.2, .75, h)) * smoothstep(0., .3, screen.y) * mix(.3, .5, mix(below, side, wide));
            float shine = max(dot(normal, normalize(vec3(-.45, .6, .75))), 0.);
            color += vec3(.85, 1., .88) * (pow(shine, 24.) * .12 + pow(shine, 160.) * .5) * depth * depth + vec3(.05, .3, .15) * ring;
            color *= .9 + .12 * power;
            color += (hash(gl_FragCoord.xy) - .5) * (.025 + .08 * color.g);
            gl_FragColor = vec4(color + vec3(.004, .031, .024), 1.);
        }`;

    const hero = document.querySelector('.hero');
    const canvas = document.querySelector('.city');
    const button = document.querySelector('.pause');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uniform = Object.fromEntries(['size', 'pointer', 'origin', 'time', 'pulse', 'power', 'fold'].map(n => [n, gl.getUniformLocation(program, n)]));

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const target = [0, 0], pointer = [0, 0];
    let origin = [.5, .5], signedAt = -1e6, signed = document.querySelectorAll('.holders [aria-pressed=true]').length >= 2, power = 0, frame = 0, ready = false, visible = true, paused = false, clock = 4, last = 0, fold = .62;

    function resize() {
        // The liquid is soft, so large screens draw it at a capped resolution.
        const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(2e6 / (canvas.clientWidth * canvas.clientHeight || 1)));
        const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
        if (canvas.width === width && canvas.height === height) return;
        canvas.width = width;
        canvas.height = height;
        // On narrow screens the liquid starts below the headline and its buttons.
        const box = canvas.getBoundingClientRect();
        fold = 1 - (hero.querySelector('.actions').getBoundingClientRect().bottom - box.top) / box.height;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniform.size, canvas.width, canvas.height);
        // Resizing clears the canvas, so redraw before the browser paints it.
        cancelAnimationFrame(frame);
        draw(performance.now());
    }

    function draw(now) {
        frame = 0;
        if (!ready || gl.isContextLost()) return;
        const frozen = still.matches || paused;
        // The liquid keeps its own clock, so it resumes where it stopped.
        if (!frozen) clock += Math.min(now - last, 100) / 1000;
        last = now;
        pointer.forEach((v, i) => { pointer[i] += (target[i] - v) * .1; });
        power += ((signed ? 1 : 0) - power) * (signed ? .36 : .08);
        if (frozen) power = signed ? 1 : 0;
        gl.uniform1f(uniform.time, clock);
        gl.uniform1f(uniform.pulse, frozen ? 5 : Math.min((now - signedAt) / 1000, 60));
        gl.uniform1f(uniform.power, power);
        gl.uniform1f(uniform.fold, fold);
        gl.uniform2f(uniform.pointer, ...pointer);
        gl.uniform2f(uniform.origin, ...origin);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.classList.add('live');
        if (!frozen) start();
    }
    // Thirty frames a second is smooth enough for a slow liquid and saves battery.
    function tick(now) {
        frame = 0;
        if (now - last < 30) start();
        else draw(now);
    }
    function start() {
        if (ready && visible && !frame) frame = requestAnimationFrame(tick);
    }

    const image = new Image();
    image.onload = () => {
        if (gl.isContextLost()) return;
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image);
        for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
        if (gl.getError()) return;
        ready = true;
        button.hidden = false;
        new ResizeObserver(resize).observe(canvas);
    };
    image.src = 'assets/images/new-york-city.webp';

    new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; start(); }).observe(hero);
    canvas.addEventListener('webglcontextlost', () => { ready = false; button.hidden = true; canvas.classList.remove('live'); });
    still.addEventListener('change', start);
    button.addEventListener('click', () => {
        paused = !paused;
        button.classList.toggle('paused', paused);
        button.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} background motion`);
        start();
    });
    hero.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const box = canvas.getBoundingClientRect();
        target[0] = (e.clientX - box.left) / box.width * 2 - 1;
        target[1] = 1 - (e.clientY - box.top) / box.height * 2;
    });
    document.addEventListener('signer', e => {
        if (e.detail && !signed) {
            const box = canvas.getBoundingClientRect(), keys = document.querySelector('.keys').getBoundingClientRect();
            origin = [(keys.left + keys.width / 2 - box.left) / box.width, 1 - (keys.top + keys.height / 2 - box.top) / box.height];
            signedAt = performance.now() + 350;
        }
        signed = e.detail;
        start();
    });
})();
