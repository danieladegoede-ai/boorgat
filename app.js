document.addEventListener('DOMContentLoaded', () => {
  // Core Elements
  const channelCards = document.querySelectorAll('.channel-card');
  const videoFrame = document.getElementById('video-frame');
  const currentStreamName = document.getElementById('current-stream-name');
  const currentStreamUrl = document.getElementById('current-stream-url');
  const reloadBtn = document.getElementById('reload-btn');
  const theaterBtn = document.getElementById('theater-btn');
  const mainLayout = document.getElementById('main-layout');
  const timeWidget = document.getElementById('time-widget');

  // Retro TV Specific Elements
  const retroTvCabinet = document.getElementById('retro-tv-cabinet');
  const channelDial = document.getElementById('channel-dial');
  const volumeDial = document.getElementById('volume-dial');
  const tvPowerBtn = document.getElementById('tv-power-btn');
  const staticCanvas = document.getElementById('tv-static-canvas');
  const ctx = staticCanvas.getContext('2d');

  // Active state variables
  let activeCard = document.querySelector('.channel-card.active');
  let isTvOn = true;
  let activeStreamUrl = videoFrame.src;
  let currentVolumeRotation = 45;

  // Set low-res canvas static size (stretched by CSS for premium blocky pixel retro static)
  staticCanvas.width = 200;
  staticCanvas.height = 150;

  // Noise generator variables
  let noiseInterval = null;
  let staticTimeout = null;

  // Draws random grayscale pixels to simulate static noise
  const drawStaticNoise = () => {
    const imgData = ctx.createImageData(staticCanvas.width, staticCanvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const val = Math.floor(Math.random() * 255);
      data[i] = val;       // Red
      data[i + 1] = val;   // Green
      data[i + 2] = val;   // Blue
      data[i + 3] = 255;   // Alpha
    }
    ctx.putImageData(imgData, 0, 0);
  };

  // Triggers static noise overlay for a specified duration
  const triggerStaticNoise = (duration = 450) => {
    staticCanvas.classList.add('show-static');
    if (noiseInterval) clearInterval(noiseInterval);
    noiseInterval = setInterval(drawStaticNoise, 50);

    if (staticTimeout) clearTimeout(staticTimeout);
    staticTimeout = setTimeout(() => {
      staticCanvas.classList.remove('show-static');
      clearInterval(noiseInterval);
      noiseInterval = null;
    }, duration);
  };

  // Clock Widget update logic
  const updateTime = () => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    timeWidget.textContent = timeString;
  };
  setInterval(updateTime, 1000);
  updateTime();

  // Channel switching logic
  const switchChannel = (card, cardIndex) => {
    if (!card) return;

    // Get stream details
    const url = card.getAttribute('data-stream-url');
    const name = card.querySelector('.channel-title').textContent;

    // Update variables
    activeStreamUrl = url;

    // Rotate Channel Dial physically (45 degrees per channel card)
    const index = cardIndex !== undefined ? cardIndex : Array.from(channelCards).indexOf(card);
    const rotationDeg = index * 45;
    channelDial.style.transform = `rotate(${rotationDeg}deg)`;

    // Check if TV is powered off; if so, power it on first
    if (!isTvOn) {
      toggleTvPower();
    }

    // Trigger static noise transition
    triggerStaticNoise(500);

    // Update titles and load the stream in the background of the static flash
    currentStreamName.textContent = name;
    currentStreamUrl.textContent = url;

    setTimeout(() => {
      if (isTvOn) {
        videoFrame.src = url;
      }
    }, 150);

    // Swap active highlights
    if (activeCard && activeCard !== card) {
      activeCard.classList.remove('active');
      const prevBadge = activeCard.querySelector('.badge');
      if (prevBadge) {
        prevBadge.classList.remove('active-badge');
        prevBadge.classList.add('offline-badge');
        prevBadge.textContent = 'STANDBY';
      }
    }

    card.classList.add('active');
    const newBadge = card.querySelector('.badge');
    if (newBadge) {
      newBadge.classList.remove('offline-badge');
      newBadge.classList.add('active-badge');
      newBadge.textContent = 'ACTIVE';
    }

    activeCard = card;

    // Scroll container to keep channel element in view
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  // Click handler for channel list cards
  channelCards.forEach((card, index) => {
    card.addEventListener('click', () => switchChannel(card, index));
  });

  // Reload handler
  const reloadStream = () => {
    if (!isTvOn) return;
    
    // Static noise to hide the ugly iframe refresh flash
    triggerStaticNoise(400);

    setTimeout(() => {
      if (isTvOn) {
        const currentSrc = videoFrame.src;
        videoFrame.src = '';
        setTimeout(() => {
          if (isTvOn) videoFrame.src = currentSrc;
        }, 50);
      }
    }, 100);

    // Button hover feedback
    reloadBtn.style.opacity = '0.6';
    setTimeout(() => reloadBtn.style.opacity = '1', 300);
  };
  reloadBtn.addEventListener('click', reloadStream);

  // Power Switch Toggle logic
  const toggleTvPower = () => {
    isTvOn = !isTvOn;
    if (isTvOn) {
      // Power On
      tvPowerBtn.classList.add('tv-power-on');
      retroTvCabinet.classList.remove('tv-off');
      triggerStaticNoise(600);
      setTimeout(() => {
        if (isTvOn) videoFrame.src = activeStreamUrl;
      }, 250);
    } else {
      // Power Off
      tvPowerBtn.classList.remove('tv-power-on');
      retroTvCabinet.classList.add('tv-off');
      videoFrame.src = 'about:blank';
      if (noiseInterval) {
        clearInterval(noiseInterval);
        noiseInterval = null;
      }
      staticCanvas.classList.remove('show-static');
    }
  };
  tvPowerBtn.addEventListener('click', toggleTvPower);

  // Dial Interaction helpers
  // Click on Channel Dial to cycle to the next channel
  channelDial.addEventListener('click', () => {
    const currentIndex = Array.from(channelCards).indexOf(activeCard);
    const nextIndex = (currentIndex + 1) % channelCards.length;
    switchChannel(channelCards[nextIndex], nextIndex);
  });

  // Click on Volume Dial to rotate volume indicator gauge
  volumeDial.addEventListener('click', () => {
    currentVolumeRotation = (currentVolumeRotation + 30) % 360;
    volumeDial.style.transform = `rotate(${currentVolumeRotation}deg)`;
  });

  // Focus / Theater Mode toggle
  const toggleTheaterMode = () => {
    mainLayout.classList.toggle('theater-mode');
    theaterBtn.classList.toggle('active-focus');
    
    if (mainLayout.classList.contains('theater-mode')) {
      theaterBtn.innerHTML = '<span class="icon">💻</span> Normal Mode';
    } else {
      theaterBtn.innerHTML = '<span class="icon">🎭</span> Focus Mode';
    }
  };
  theaterBtn.addEventListener('click', toggleTheaterMode);

  // Keyboard Shortcuts Handler
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    const key = e.key.toLowerCase();

    // 1-7 keys load channel indexes 0-6
    if (key >= '1' && key <= '7') {
      const index = parseInt(key) - 1;
      if (index >= 0 && index < channelCards.length) {
        switchChannel(channelCards[index], index);
      }
    }

    // [F] focus mode toggle
    if (key === 'f') {
      toggleTheaterMode();
    }

    // [R] refresh stream
    if (key === 'r') {
      reloadStream();
    }

    // [P] TV power toggle
    if (key === 'p') {
      toggleTvPower();
    }
  });
});
