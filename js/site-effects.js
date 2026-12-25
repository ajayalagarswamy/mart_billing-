(function () {
    const dateElement = document.getElementById('site-date');
    const timeElement = document.getElementById('site-time');
    const greetingElement = document.getElementById('festive-greeting');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function updateClock() {
        const now = new Date();
        dateElement.textContent = new Intl.DateTimeFormat('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }).format(now);
        dateElement.dateTime = now.toISOString();
        timeElement.textContent = new Intl.DateTimeFormat('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        }).format(now);
        timeElement.dateTime = now.toISOString();

        const isNewYear = now.getMonth() === 0 && now.getDate() === 1;
        const isFestiveSeason = now.getMonth() === 11 || isNewYear;
        document.body.classList.toggle('is-festive', isFestiveSeason);
        document.body.classList.toggle('is-new-year', isNewYear);
        greetingElement.textContent = isNewYear ? 'Happy New Year!' : "Season's greetings";
        greetingElement.hidden = !isFestiveSeason;
        return { isFestiveSeason, isNewYear };
    }

    function startCelebration(isNewYear) {
        if (reducedMotion.matches || document.getElementById('holiday-celebration')) return;

        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.id = 'holiday-celebration';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);

        const flakes = [];
        const confettiColors = ['#e8bd62', '#fff', '#c8473a', '#2f7955', '#d7e8d9'];
        let width = 0;
        let height = 0;

        function resizeCanvas() {
            const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * pixelRatio;
            canvas.height = height * pixelRatio;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

            const flakeCount = Math.min(70, Math.max(28, Math.round(width / 18)));
            flakes.length = 0;
            for (let index = 0; index < flakeCount; index += 1) {
                flakes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    radius: Math.random() * 2.2 + 0.8,
                    speed: Math.random() * 0.7 + 0.35,
                    drift: Math.random() * 0.6 - 0.3,
                    opacity: Math.random() * 0.45 + 0.35,
                    color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
                    rotation: Math.random() * Math.PI,
                    spin: Math.random() * 0.06 - 0.03
                });
            }
        }

        function drawSnowfall() {
            context.clearRect(0, 0, width, height);
            flakes.forEach(flake => {
                if (isNewYear) {
                    context.save();
                    context.translate(flake.x, flake.y);
                    context.rotate(flake.rotation);
                    context.fillStyle = flake.color;
                    context.globalAlpha = flake.opacity;
                    context.fillRect(-flake.radius, -flake.radius / 2, flake.radius * 2, flake.radius);
                    context.restore();
                    flake.rotation += flake.spin;
                } else {
                    context.beginPath();
                    context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
                    context.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
                    context.fill();
                }

                flake.y += flake.speed;
                flake.x += flake.drift;
                if (flake.y > height + flake.radius) {
                    flake.y = -flake.radius;
                    flake.x = Math.random() * width;
                }
                if (flake.x < -flake.radius) flake.x = width + flake.radius;
                if (flake.x > width + flake.radius) flake.x = -flake.radius;
            });
            window.requestAnimationFrame(drawSnowfall);
        }

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        window.requestAnimationFrame(drawSnowfall);
    }

    const celebration = updateClock();
    window.setInterval(updateClock, 1000);
    if (celebration.isFestiveSeason) startCelebration(celebration.isNewYear);
})();
