'use strict';

// Draws the skyline photo and uses its own bright pixels as green city lights.
// Without WebGL the hero keeps the plain CSS photo.
(() => {
    const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
    const FRAGMENT = `
        precision highp float;
        uniform sampler2D photo;
        uniform vec2 size, pointer, origin;
        uniform float time, pulse, power;
        const vec3 GREEN = vec3(.13, .86, .46);

        float hash(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3. - 2. * f);
            return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
        }

        void main() {
            vec2 screen = gl_FragCoord.xy / size;
            float aspect = size.x / size.y;
            vec2 cover = aspect > 1.6667 ? vec2(1., 1.6667 / aspect) : vec2(aspect / 1.6667, 1.);

            // Lower in the frame is closer to the camera, so it moves further.
            float near = 1.2 - screen.y;
            vec2 uv = (screen - .5) * cover * (.9 - .035 * sin(time * .11)) + .5;
            uv += vec2(sin(time * .07) * .012, 0.) * near + pointer * vec2(-.014, -.008) * near;

            // A slight softening keeps small windows from turning into hard pixels.
            vec2 dx = vec2(.0009, 0.), dy = vec2(0., .0015);
            float light = texture2D(photo, uv).r * .4 + (texture2D(photo, uv + dx).r + texture2D(photo, uv - dx).r + texture2D(photo, uv + dy).r + texture2D(photo, uv - dy).r) * .15;

            float wide = step(1.1, aspect);
            float calm = mix(mix(.75, .3, smoothstep(.45, .62, screen.y)), mix(.26, 1., smoothstep(.28, .62, screen.x)), wide);

            // Slow green haze drifting between the buildings.
            float haze = noise(uv * vec2(3., 2.2) + vec2(time * .05, -time * .03)) * .6 + noise(uv * vec2(7., 5.) - vec2(time * .07, time * .02)) * .4;
            haze = smoothstep(.35, .85, haze);

            // A wave of light that rolls from the horizon toward the viewer.
            float front = 1.25 - fract(time / 9.) * 1.7;
            float behind = screen.y + .05 * sin(uv.x * 9.) - front;
            float wave = smoothstep(-.12, .06, behind) * exp(-max(behind, 0.) * 3.5);

            // The pulse sent out from the keys on a valid signature.
            float age = max(pulse, 0.);
            float reach = distance(screen * vec2(aspect, 1.), origin * vec2(aspect, 1.)) - pulse * .95;
            float ring = exp(-reach * reach * 40.) * exp(-age * .6) * step(0., pulse) * power;
            float lit = (1. - smoothstep(-.35, .25, reach)) * power * (.45 + .35 * exp(-age * .5));

            vec2 away = (screen - .5 - pointer * .5) * vec2(aspect, 1.);
            float cursor = exp(-9. * dot(away, away)) * .35 * wide;

            // The green only tints and lifts the photo, so its own tones and shapes stay intact.
            float glow = haze * .3 + wave * .5 + lit + ring * .9 + cursor;
            vec3 color = light * vec3(.27, .3, .285) * calm;
            color += GREEN * calm * glow * (light * .52 + .035);
            color *= smoothstep(0., .3, screen.y) * (1. - .45 * smoothstep(.75, 1., screen.y));
            gl_FragColor = vec4(color + vec3(.035, .047, .039), 1.);
        }`;

    const hero = document.querySelector('.hero');
    const canvas = document.querySelector('.city');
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
    const uniform = Object.fromEntries(['size', 'pointer', 'origin', 'time', 'pulse', 'power'].map(n => [n, gl.getUniformLocation(program, n)]));

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const target = [0, 0], pointer = [0, 0];
    let origin = [.5, .5], signedAt = -1e6, signed = document.querySelectorAll('.holders [aria-pressed=true]').length >= 2, power = 0, frame = 0, ready = false, visible = true;

    function resize() {
        const scale = Math.min(devicePixelRatio, 1.5);
        const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale);
        if (canvas.width === width && canvas.height === height) return;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uniform.size, canvas.width, canvas.height);
        // Resizing clears the canvas, so redraw before the browser paints it.
        cancelAnimationFrame(frame);
        draw(performance.now());
    }

    function draw(now) {
        frame = 0;
        if (!ready || gl.isContextLost()) return;
        pointer.forEach((v, i) => { pointer[i] += (target[i] - v) * .05; });
        power += ((signed ? 1 : 0) - power) * (signed ? .2 : .04);
        if (still.matches) power = signed ? 1 : 0;
        gl.uniform1f(uniform.time, still.matches ? 4 : now / 1000);
        gl.uniform1f(uniform.pulse, still.matches ? 5 : Math.min((now - signedAt) / 1000, 60));
        gl.uniform1f(uniform.power, power);
        gl.uniform2f(uniform.pointer, ...pointer);
        gl.uniform2f(uniform.origin, ...origin);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        canvas.classList.add('live');
        if (!still.matches) start();
    }
    function start() {
        if (ready && visible && !frame) frame = requestAnimationFrame(draw);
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
        new ResizeObserver(resize).observe(canvas);
    };
    image.src = 'assets/images/new-york-city.webp';

    new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; start(); }).observe(hero);
    canvas.addEventListener('webglcontextlost', () => { ready = false; canvas.classList.remove('live'); });
    still.addEventListener('change', start);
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
