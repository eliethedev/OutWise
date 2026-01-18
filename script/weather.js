const weatherApiKey = '8a198f971e7c087c53ff658b2499a2fb';
let currentLocation = null;
let currentWeather = null;
let currentPurpose = 'errand';
let clockInterval = null;

const purposeConfig = {
    errand: {
        name: 'Errand',
        icon: 'fa-shopping-cart',
        rainThreshold: 60,
        tempThreshold: 35,
        uvThreshold: 8,
        checkUV: false,
        checkTemp: true,
        checkRain: true
    },
    walk: {
        name: 'Walk',
        icon: 'fa-walking',
        rainThreshold: 40,
        tempThreshold: 34,
        uvThreshold: 7,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    },
    ride: {
        name: 'Ride',
        icon: 'fa-bicycle',
        rainThreshold: 70,
        tempThreshold: null,
        uvThreshold: null,
        checkUV: false,
        checkTemp: false,
        checkRain: true
    },
    exercise: {
        name: 'Exercise',
        icon: 'fa-dumbbell',
        rainThreshold: 30,
        tempThreshold: 32,
        uvThreshold: 6,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    },
    school: {
        name: 'School',
        icon: 'fa-school',
        rainThreshold: 70,  // Higher threshold since it's a must-go
        tempThreshold: 38,  // Higher threshold for heat warnings
        uvThreshold: 8,     // Slightly higher UV threshold
        checkUV: true,
        checkTemp: true,
        checkRain: true,
        isMandatory: true   // Flag to indicate this is a must-go activity
    },
    outing: {
        name: 'Outing',
        icon: 'fa-tree',
        rainThreshold: 40,
        tempThreshold: 34,
        uvThreshold: 8,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    },
    sports: {
        name: 'Sports',
        icon: 'fa-football',
        rainThreshold: 30,
        tempThreshold: 32,
        uvThreshold: 6,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    },
    travel: {
        name: 'Travel',
        icon: 'fa-plane',
        rainThreshold: 40,
        tempThreshold: 34,
        uvThreshold: 8,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    },
    work: {
        name: 'Work',
        icon: 'fa-briefcase',
        rainThreshold: 40,
        tempThreshold: 34,
        uvThreshold: 8,
        checkUV: true,
        checkTemp: true,
        checkRain: true
    }
};


/**
 * Maps a 24-hour time to natural time phases
 * @param {number} hours - The hour in 24-hour format (0-23)
 * @returns {Object} An object containing the time phase and its display name
 */
function getTimePhase(hours) {
    // Define time phases with their 24-hour ranges and display names
    const phases = [
        { id: 'midnight', name: 'Late Night', start: 0, end: 4 },    // 12:00 AM - 4:59 AM
        { id: 'dawn', name: 'Dawn', start: 5, end: 6 },              // 5:00 AM - 6:59 AM
        { id: 'sunrise', name: 'Sunrise', start: 7, end: 8 },        // 7:00 AM - 8:59 AM
        { id: 'morning', name: 'Morning', start: 9, end: 11 },       // 9:00 AM - 11:59 AM
        { id: 'afternoon', name: 'Afternoon', start: 12, end: 16 },  // 12:00 PM - 4:59 PM
        { id: 'sunset', name: 'Sunset', start: 17, end: 18 },        // 5:00 PM - 6:59 PM
        { id: 'evening', name: 'Evening', start: 19, end: 23 }       // 7:00 PM - 11:59 PM
    ];

    // Ensure hours is within valid range
    const currentHour = Math.max(0, Math.min(23, hours));
    
    // Find the matching phase
    return phases.find(phase => currentHour >= phase.start && currentHour <= phase.end) || phases[0];
}

function updateClock() {
    const now = new Date();
    const hours24 = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    
    // Get 12-hour format for display
    const ampm = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12; // Convert to 12-hour format
    
    // Update the time display
    document.getElementById('current-time').textContent = `${hours12}:${minutes} ${ampm}`;
    
    // Get and store the current time phase
    const timePhase = getTimePhase(hours24);
    
    // Update any elements that need the time phase
    const timePhaseElement = document.getElementById('time-phase');
    if (timePhaseElement) {
        timePhaseElement.textContent = timePhase.name;
    }
    
    return timePhase; // Return the time phase for other functions to use
}

function init() {
    // Initialize and start the clock
    updateClock();
    clockInterval = setInterval(updateClock, 1000);
    
    // Setup other functionality
    setupPurposeButtons();
    setupEventListeners();
    setupModal();
    getLocation();
}

function setupModal() {
    const modal = document.getElementById('gcash-modal');
    const btn = document.getElementById('donate-btn');
    const span = document.getElementsByClassName('close-btn')[0];

    // Open modal when button is clicked
    btn.onclick = function() {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Prevent scrolling when modal is open
    }

    // Close modal when X is clicked
    span.onclick = function() {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }

    // Close modal when clicking outside the modal content
    window.onclick = function(event) {
        if (event.target == modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }
}

function setupPurposeButtons() {
    const buttons = document.querySelectorAll('.purpose-btn');
    buttons.forEach(button => {
        button.addEventListener('click', () => {
            buttons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentPurpose = button.dataset.purpose;
            if (currentWeather) {
                updateVerdict();
            }
        });
    });
}

function setupEventListeners() {
    document.getElementById('check-again').addEventListener('click', () => {
        if (currentLocation) {
            getWeather(currentLocation.lat, currentLocation.lon);
        } else {
            getLocation();
        }
    });

}

function getLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                currentLocation = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                };
                getWeather(currentLocation.lat, currentLocation.lon);
            },
            error => {
                console.error('Error getting location:', error);
                updateUI('error', 'Unable to get your location. Redirect to a Browser and enable location permission.');
            }
        );
    } else {
       updateUI('error', 'Geolocation is not supported by your browser.');
    }
}

async function searchByCity(city) {
    try {
        const response = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${weatherApiKey}`);
        const data = await response.json();
        
        if (data && data.length > 0) {
            currentLocation = {
                lat: data[0].lat,
                lon: data[0].lon,
                name: data[0].name
            };
            document.getElementById('location-input').style.display = 'none';
            getWeather(currentLocation.lat, currentLocation.lon);
        } else {
            updateUI('error', 'City not found. Please try another name.');
        }
    } catch (error) {
        console.error('Error searching city:', error);
        updateUI('error', 'Error searching for city. Please try again.');
    }
}

async function getWeather(lat, lon) {
    updateUI('loading', 'Fetching weather data...');

    try {
        const currentResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${weatherApiKey}`
        );
        const forecastResponse = await fetch(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${weatherApiKey}`
        );

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        if (!currentData || !forecastData) {
            throw new Error('Weather data unavailable');
        }

        const now = Math.floor(Date.now() / 1000);
        const isDaytime = now > currentData.sys.sunrise && now < currentData.sys.sunset;
        const nextForecast = forecastData.list[0];
        // Get rain volume in mm for the next hour (from 3h forecast)
        const rainVolumeMm = nextForecast.rain ? nextForecast.rain['3h'] : 0;
        // Get probability of precipitation (0-1) and convert to percentage
        const rainProbability = nextForecast.pop * 100; // pop is probability of precipitation (0-1)

        currentWeather = {
            temp: Math.round(currentData.main.temp),
            feelsLike: Math.round(currentData.main.feels_like),
            humidity: currentData.main.humidity,
            windSpeed: currentData.wind.speed,
            condition: currentData.weather[0].main.toLowerCase(),
            description: currentData.weather[0].description,
            isDaytime: isDaytime,
            rainVolume: rainVolumeMm, // Rain volume in mm
            rainProbability: rainProbability, // Rain probability as percentage (0-100)
            visibility: currentData.visibility / 1000, // Convert meters to km
            cloudiness: currentData.clouds?.all || 0,
            uvIndex: 5, // Default value as UV index requires One Call API
            icon: currentData.weather[0].icon
        };

        updateWeatherUI();
        updateVerdict();
    } catch (error) {
        console.error('Error fetching weather:', error);
        updateUI('error', 'Failed to fetch weather data. Please try again.');
    }
}

function updateWeatherUI() {
    document.getElementById('temperature').textContent = `${currentWeather.temp}°C`;
    // Show both rain probability and volume
    document.getElementById('rain-probability').innerHTML = `
        <div>${currentWeather.rainVolume.toFixed(1)} <small>mm</small></div>
    `;
    document.getElementById('uv-index').textContent = currentWeather.uvIndex.toFixed(1);
    document.getElementById('wind-speed').textContent = `${Math.round(currentWeather.windSpeed)} km/h`;
    document.getElementById('humidity').textContent = `${currentWeather.humidity}%`;
}
function getWeatherTips(weather, purpose) {
    const config = purposeConfig[purpose];
    const tips = [];
    const rainThreshold = config.rainThreshold || 30;
    const tempThreshold = config.tempThreshold || 30;
    const uvThreshold = config.uvThreshold || 6;
    const isActiveOutdoorActivity = ['walk', 'ride', 'exercise', 'outing', 'sports'].includes(purpose);
    
    // Item recommendations based on purpose and weather
    const itemRecommendations = {
        school: {
            rain: ['umbrella', 'raincoat', 'waterproof shoes', 'extra socks', 'waterproof backpack cover'],
            hot: ['water bottle', 'hat', 'sunscreen', 'light clothing', 'portable fan', 'sunglasses'],
            cold: ['warm jacket', 'gloves', 'scarf', 'thermos with hot drink', 'beanie', 'extra socks'],
            uv: ['sunscreen SPF 30+', 'hat', 'sunglasses', 'light long-sleeve shirt', 'lip balm with SPF'],
            wind: ['windbreaker', 'hair ties', 'hat with strap', 'backpack strap covers'],
            general: ['backpack', 'water bottle', 'snacks', 'extra mask', 'notebook', 'pens/pencils', 'laptop/tablet']
        },
        work: {
            rain: ['umbrella', 'waterproof shoes', 'plastic bag for electronics', 'waterproof briefcase'],
            hot: ['water bottle', 'portable fan', 'extra shirt', 'lightweight suit or clothing'],
            cold: ['coat', 'scarf', 'gloves', 'hand warmers', 'warm socks'],
            wind: ['windbreaker', 'secure hat', 'umbrella strap cover'],
            uv: ['sunscreen', 'hat', 'sunglasses'],
            general: ['laptop', 'notebook', 'lunch', 'ID badge', 'charger', 'documents', 'mask']
        },
        exercise: {
            rain: ['waterproof jacket', 'quick-dry clothes', 'towel', 'waterproof phone pouch'],
            hot: ['sports drink', 'sunscreen', 'cap', 'cooling towel', 'hydration pack'],
            cold: ['thermal wear', 'gloves', 'ear warmers', 'hydration pack', 'warm-up jacket'],
            wind: ['windbreaker', 'secure cap/hat'],
            uv: ['sunscreen', 'hat', 'sunglasses'],
            general: ['water bottle', 'towel', 'proper shoes', 'sports watch', 'headphones', 'snack bar']
        },
        sports: {
            rain: ['waterproof gear', 'extra socks', 'grip gloves', 'dry towel', 'rain-resistant ball'],
            hot: ['sports drink', 'cooling towel', 'sunscreen', 'cap', 'hydration pack'],
            cold: ['thermal base layer', 'gloves', 'warm-up gear', 'ear warmers', 'hat'],
            wind: ['windbreaker', 'secure cap/hat', 'extra laces'],
            uv: ['sunscreen', 'hat', 'sunglasses'],
            general: ['equipment', 'water bottle', 'towel', 'first aid kit', 'sports bag', 'extra clothing']
        },
        errand: {
            rain: ['umbrella', 'raincoat', 'waterproof shoes', 'plastic bags'],
            hot: ['water bottle', 'hat', 'sunglasses', 'light clothing'],
            cold: ['jacket', 'scarf', 'gloves', 'warm hat'],
            wind: ['windbreaker', 'secure hat', 'backpack cover'],
            uv: ['sunscreen', 'hat', 'sunglasses'],
            general: ['wallet', 'phone', 'shopping list', 'reusable bags', 'snacks']
        },
        travel: {
            rain: ['umbrella', 'raincoat', 'waterproof shoes', 'waterproof luggage cover'],
            hot: ['water bottle', 'hat', 'sunscreen', 'light clothing', 'cooling towel'],
            cold: ['jacket', 'gloves', 'scarf', 'thermal socks', 'beanie'],
            wind: ['windbreaker', 'secure hat', 'scarf'],
            uv: ['sunscreen', 'hat', 'sunglasses'],
            general: ['passport/ID', 'tickets', 'charger/power bank', 'snacks', 'map or app', 'travel pillow']
        },
        outing: {
            rain: ['umbrella', 'raincoat', 'waterproof shoes', 'plastic bags for electronics'],
            hot: ['water bottle', 'hat', 'sunscreen', 'sunglasses', 'light clothing', 'snacks'],
            cold: ['jacket', 'scarf', 'gloves', 'beanie', 'warm socks'],
            wind: ['windbreaker', 'secure hat', 'hair ties'],
            uv: ['sunscreen', 'hat', 'sunglasses', 'lip balm SPF'],
            general: ['backpack', 'water bottle', 'snacks', 'first aid kit', 'camera', 'phone']
        },
        default: {
            rain: ['umbrella', 'waterproof jacket', 'waterproof bag'],
            hot: ['water bottle', 'hat', 'sunscreen', 'sunglasses', 'cooling towel'],
            cold: ['jacket', 'scarf', 'gloves', 'warm hat', 'thermal socks'],
            wind: ['windbreaker', 'hair ties', 'eye protection'],
            uv: ['sunscreen', 'hat', 'sunglasses', 'light long-sleeve'],
            general: ['phone', 'water', 'snacks', 'first aid kit', 'charger', 'mask']
        }
    };
    
    
    // Get current time phase
    const now = new Date();
    const timePhase = getTimePhase(now.getHours());

    // Activity-specific tips based on weather conditions
    const activityTips = {
        errand: {
            rain: (intensity) => `${intensity} rain expected. Consider bringing an umbrella or rescheduling non-essential errands.`,
            hot: (temp) => `Hot outside (${temp}°C). Stay hydrated and take breaks in air-conditioned areas.`,
            cold: (temp) => `Chilly (${temp}°C). Dress warmly for your errands.`,
            wind: (speed) => `Windy (${speed} km/h). Hold onto light items and be cautious with umbrellas.`
        },
        walk: {
            rain: (intensity) => `${intensity} rain expected. Wear waterproof shoes and bring an umbrella.`,
            hot: (temp) => `Hot (${temp}°C) for walking. Go early or late to avoid peak heat.`,
            cold: (temp) => `Chilly (${temp}°C). Dress in layers for your walk.`,
            wind: (speed) => `Windy (${speed} km/h). Consider a windproof jacket.`,
            uv: (uv) => `High UV (${uv}). Wear a hat and sunscreen.`
        },
        ride: {
            rain: (intensity) => `Wet conditions. Use fenders and lights, and be extra cautious on turns.`,
            hot: (temp) => `Hot (${temp}°C). Bring extra water and take breaks in shade.`,
            cold: (temp) => `Chilly (${temp}°C). Wear windproof and warm cycling gear.`,
            wind: (speed) => `Strong crosswinds (${speed} km/h). Be extra careful on open roads.`,
            visibility: `Low visibility. Use bright lights and reflective gear.`
        },
        exercise: {
            rain: (intensity) => `Wet conditions. Consider indoor alternatives or waterproof gear.`,
            hot: (temp) => `Hot (${temp}°C). Exercise in the shade and stay hydrated.`,
            cold: (temp) => `Cold (${temp}°C). Warm up thoroughly and dress in layers.`,
            uv: (uv) => `High UV (${uv}). Exercise in shade or wear sun protection.`,
            airQuality: (aqi) => `Poor air quality (${aqi}). Consider indoor exercise.`
        },
        school: {
            rain: (intensity) => `${intensity} rain expected. Pack a raincoat, umbrella, and waterproof shoes.`,
            hot: (temp) => `Hot day (${temp}°C). Pack extra water, a hat, and light clothing.`,
            cold: (temp) => `Cold (${temp}°C). Dress in warm layers including a jacket and gloves.`,
            uv: (uv) => `High UV (uv.toFixed(1)). Apply broad-spectrum SPF 30+ sunscreen before school.`,
            wind: (speed) => `Windy (${speed} km/h). Secure loose items and dress appropriately.`,
            visibility: `Reduced visibility. Wear bright/reflective clothing and be extra cautious.`
        },
        work: {
            rain: (intensity) => `${intensity} rain for commute. Leave earlier and bring rain gear.`,
            hot: (temp) => `Hot (${temp}°C). Stay hydrated at work.`,
            cold: (temp) => `Cold (${temp}°C). Dress warmly for your commute.`,
            wind: (speed) => `Windy (${speed} km/h). Secure loose items.`
        },
        sports: {
            rain: (intensity) => `Wet conditions. Check if game/practice is still on.`,
            hot: (temp) => `Hot (${temp}°C). Take extra water and cooling breaks.`,
            cold: (temp) => `Cold (${temp}°C). Warm up thoroughly before playing.`,
            wind: (speed) => `Windy (${speed} km/h). Will affect ball sports.`
        },
        travel: {
            rain: (intensity) => `${intensity} rain expected. Allow extra travel time.`,
            hot: (temp) => `Hot (${temp}°C). Stay hydrated during your trip.`,
            cold: (temp) => `Cold (${temp}°C). Dress for the weather.`,
            wind: (speed) => `Windy (${speed} km/h). Check for travel delays.`
        },
        outing: {
            rain: (intensity) => `Pack rain gear for your ${intensity} outing.`,
            hot: (temp) => `Hot (${temp}°C). Plan for shade and hydration.`,
            cold: (temp) => `Chilly (${temp}°C). Dress warmly for your outing.`,
            uv: (uv) => `High UV (${uv}). Bring sun protection.`
        }
    };

    // Time-based greeting and tips with weather conditions
    const timeBasedTips = {
        midnight: {
            greeting: 'Late night',
            tips: [
                { 
                    condition: (w) => w.rainNextHour > 70, 
                    icon: 'cloud-rain', 
                    text: 'Heavy rain expected overnight. Consider staying in if possible.' 
                },
                { 
                    condition: (w) => w.temp < 5, 
                    icon: 'temperature-low', 
                    text: 'Freezing temperatures expected. Dress very warmly if going out.' 
                },
                { 
                    condition: () => true, 
                    icon: 'moon', 
                    text: 'It\'s late. Consider staying in or being extra cautious if going out.' 
                }
            ]
        },
        dawn: {
            greeting: 'Early morning',
            tips: [
                { 
                    condition: (w) => w.rainNextHour > 50, 
                    icon: 'cloud-rain', 
                    text: 'Rain likely this morning. Bring an umbrella and wear waterproof shoes.' 
                },
                { 
                    condition: (w) => w.visibility < 1, 
                    icon: 'smog', 
                    text: 'Dense fog this morning. Drive with extra caution and use low beams.' 
                },
                { 
                    condition: () => true, 
                    icon: 'sunrise', 
                    text: 'Early hours. Watch for reduced visibility and wet surfaces.' 
                }
            ]
        },
        sunrise: {
            greeting: 'Sunrise',
            tips: [
                { 
                    condition: (w) => w.uvIndex > 3, 
                    icon: 'sun', 
                    text: `Sunny start (UV ${weather.uvIndex.toFixed(1)}). Consider sunscreen if you'll be out.` 
                },
                { 
                    condition: (w) => w.windSpeed > 20, 
                    icon: 'wind', 
                    text: `Windy this morning (${Math.round(weather.windSpeed)} km/h). Secure loose items.` 
                },
                { 
                    condition: () => true, 
                    icon: 'coffee', 
                    text: 'Beautiful sunrise time! Take a sip of coffee.' 
                }
            ]
        },
        morning: {
            greeting: 'Morning',
            tips: [
                { 
                    condition: (w) => w.temp > 30, 
                    icon: 'temperature-high', 
                    text: `Hot morning (${Math.round(weather.temp)}°C). Stay hydrated and seek shade.` 
                },
                { 
                    condition: (w) => w.uvIndex > 5, 
                    icon: 'sun', 
                    text: `High UV this morning (${weather.uvIndex.toFixed(1)}). Sun protection recommended.` 
                },
                { 
                    condition: (w) => w.windSpeed > 20, 
                    icon: 'wind', 
                    text: `Windy this morning (${Math.round(weather.windSpeed)} km/h). Secure loose items.` 
                },
                { 
                    condition: () => true, 
                    icon: 'car', 
                    text: 'Good morning! Goodluck for your activities.' 
                }
            ]
        },
        afternoon: {
            greeting: 'Afternoon',
            tips: [
                { 
                    condition: (w) => w.uvIndex > uvThreshold, 
                    icon: 'sun', 
                    text: `High UV this afternoon (${weather.uvIndex.toFixed(1)}). Sun protection essential.` 
                },
                { 
                    condition: (w) => w.rainProbability > 40, 
                    icon: 'cloud-showers-heavy', 
                    text: `Rain (${Math.round(weather.rainProbability)}% chance, ${weather.rainVolume.toFixed(1)}mm) expected. Have an umbrella handy.` 
                },
                { 
                    condition: (w) => w.temp > 32, 
                    icon: 'temperature-high', 
                    text: `Hot afternoon (${Math.round(weather.temp)}°C). Stay hydrated and take breaks.` 
                }
            ]
        },
        sunset: {
            greeting: 'Sunset',
            tips: [
                { 
                    condition: (w) => w.rainNextHour > 50, 
                    icon: 'cloud-rain', 
                    text: 'Rain expected around sunset. Consider an early dinner indoors.' 
                },
                { 
                    condition: (w) => w.visibility < 2, 
                    icon: 'smog', 
                    text: 'Reduced visibility at sunset. Use caution if driving.' 
                },
                { 
                    condition: () => true, 
                    icon: 'sunset', 
                    text: 'Sunset time.' 
                }
            ]
        },
        evening: {
            greeting: 'Evening',
            tips: [
                { 
                    condition: (w) => w.temp < 10, 
                    icon: 'temperature-low', 
                    text: `Chilly evening (${Math.round(weather.temp)}°C). Dress warmly.` 
                },
                { 
                    condition: (w) => w.rainNextHour > 60, 
                    icon: 'cloud-moon-rain', 
                    text: 'Evening rain likely. Bring an umbrella if going out.' 
                },
                { 
                    condition: () => true, 
                    icon: 'moon', 
                    text: 'Evening hours. Be visible if walking or cycling.' 
                }
            ]
        }
    };

    // Add time-based greeting and tips
    const timeTips = timeBasedTips[timePhase.id] || timeBasedTips.afternoon;
    if (timeTips) {
        // Add time-based tips that match current conditions
        timeTips.tips.forEach(tip => {
            if (!tip.condition || tip.condition(weather)) {
                tips.push(tip);
            }
        });
    }

    // Get activity-specific tips based on weather conditions
    const currentActivityTips = activityTips[purpose] || activityTips.errand;
    const rainIntensity = weather.rainVolume > 5 ? 'Heavy' : 
                        weather.rainVolume > 1 ? 'Moderate' : 'Light';

    // Rain tips with activity-specific advice
    if (typeof weather.rainProbability === 'number' && weather.rainProbability > rainThreshold && currentActivityTips.rain) {
        const rainTip = currentActivityTips.rain(rainIntensity);
        tips.push({ icon: 'umbrella', text: rainTip });
    }

    // Temperature tips with activity-specific advice
    if (typeof weather.temp === 'number' && config.checkTemp) {
        if (weather.temp > tempThreshold && currentActivityTips.hot) {
            const tempTip = currentActivityTips.hot(Math.round(weather.temp));
            tips.push({ icon: 'temperature-high', text: tempTip });
        } else if (weather.temp < 10 && currentActivityTips.cold) {
            const tempTip = currentActivityTips.cold(Math.round(weather.temp));
            tips.push({ icon: 'temperature-low', text: tempTip });
        }
    }

    // UV index tips with activity-specific advice
    if (typeof weather.uvIndex === 'number' && config.checkUV && currentActivityTips.uv) {
        if (weather.uvIndex >= uvThreshold) {
            const uvTip = currentActivityTips.uv(weather.uvIndex.toFixed(1));
            tips.push({ icon: 'sun', text: uvTip });
        }
    }

    // Wind tips with activity-specific advice
    if (typeof weather.windSpeed === 'number' && currentActivityTips.wind) {
        if (weather.windSpeed > 10) {
            const windTip = currentActivityTips.wind(Math.round(weather.windSpeed));
            tips.push({ icon: 'wind', text: windTip });
        }
    }

    // Visibility tips with activity-specific advice
    if (typeof weather.visibility === 'number' && currentActivityTips.visibility) {
        if (weather.visibility < 3) {
            tips.push({ icon: 'eye-slash', text: currentActivityTips.visibility });
        }
    }

    // Air quality tips for relevant activities
    if (typeof weather.airQuality === 'number' && currentActivityTips.airQuality) {
        if (weather.airQuality > 100) { // AQI > 100 is considered unhealthy for sensitive groups
            const aqiTip = currentActivityTips.airQuality(weather.airQuality);
            tips.push({ icon: 'smog', text: aqiTip });
        }
    }

    // Add recommended items based on conditions
    const recommendedItems = [];
    const purposeItems = itemRecommendations[purpose] || itemRecommendations.default;
    
    // Add items based on weather conditions
    if (weather.rainProbability > rainThreshold) {
        recommendedItems.push(...(purposeItems.rain || itemRecommendations.default.rain));
    }
    if (weather.temp > tempThreshold) {
        recommendedItems.push(...(purposeItems.hot || itemRecommendations.default.hot));
    } else if (weather.temp < 10) {
        recommendedItems.push(...(purposeItems.cold || itemRecommendations.default.cold));
    }
    if (weather.uvIndex > uvThreshold && weather.isDaytime) {
        recommendedItems.push(...(purposeItems.uv || itemRecommendations.default.uv));
    }
    if (weather.windSpeed > 20) {
        recommendedItems.push(...(purposeItems.wind || itemRecommendations.default.wind));
    }
    
    // Add general purpose items
    recommendedItems.push(...(purposeItems.general || itemRecommendations.default.general));
    
    // Remove duplicates and limit to 5 most relevant items
    const uniqueItems = [...new Set(recommendedItems)].slice(0, 5);
    
    // Add items to tips if we have any
    if (uniqueItems.length > 0) {
        const itemsText = uniqueItems.map(item => `<span class="item-tag">${item}</span>`).join('');
        tips.push({
            icon: 'shopping-bag',
            text: `Consider bringing: ${itemsText}`
        });
    }
    
    // Default tip if nothing else (time-phase aware)
    if (tips.length === 0) {
        const defaultTips = {
            midnight: 'Quiet night. Perfect for peaceful walks.',
            dawn: 'Peaceful morning hours. Great for early activities.',
            sunrise: 'Beautiful sunrise! Perfect time to start your day.',
            morning: 'Lovely morning! Great weather to be outside.',
            afternoon: 'Enjoy the day! Perfect conditions outside.',
            sunset: 'Beautiful sunset! Perfect time for an evening stroll.',
            evening: 'Lovely evening! Great time to be outside.'
        };
        
        tips.push({
            icon: 'check-circle',
            text: defaultTips[timePhase.id] || 'Great conditions! Enjoy your time outside.'
        });
    }

    return tips;
}



function updateVerdict() {
    if (!currentWeather) return;

    const config = purposeConfig[currentPurpose];
    let verdict = 'GO';
    let explanation = `Great for ${config.name.toLowerCase()}!`;
    let iconId = 'icon-sun'; // Default icon
    const isDay = currentWeather.isDaytime;
    const today = new Date();
    const isSunday = today.getDay() === 0; // 0 is Sunday
    const isDangerousWeather = currentWeather.condition.includes('thunderstorm') || 
                             currentWeather.condition.includes('tornado') ||
                             currentWeather.condition.includes('hurricane');

    // Special handling for school
    if (config.isMandatory && currentPurpose === 'school') {
        if (isSunday) {
            verdict = 'NO SCHOOL';
            explanation = 'It\'s Sunday - no school today!';
            iconId = 'icon-calendar';
            updateUI(verdict, explanation, iconId);
            return; // Exit early for Sunday
        }
        
        // Handle school day with weather conditions
        if (isDangerousWeather) {
            verdict = 'GO ONLY IF SAFE';
            explanation = `Dangerous weather (${currentWeather.condition}). Only go if it's safe to travel.`;
            iconId = 'icon-storm';
        } 
        else if ((config.checkRain && currentWeather.rainProbability > config.rainThreshold) ||
                (config.checkTemp && currentWeather.temp > config.tempThreshold) ||
                (config.checkUV && currentWeather.uvIndex > config.uvThreshold && isDay)) {
            verdict = 'GO, BE PREPARED';
            const conditions = [];
            
            if (currentWeather.rainProbability > config.rainThreshold) {
                conditions.push(`rain (${Math.round(currentWeather.rainProbability)}%)`);
                iconId = 'icon-rain';
            }
            if (currentWeather.temp > config.tempThreshold) {
                conditions.push(`hot (${currentWeather.temp}°C)`);
                iconId = 'icon-hot';
            }
            if (currentWeather.uvIndex > config.uvThreshold && isDay) {
                conditions.push(`high UV (${currentWeather.uvIndex.toFixed(1)})`);
                iconId = 'icon-sun';
            }
            
            explanation = `Be prepared for ${conditions.join(' and ')}. School is still on!`;
        } else if (!isDay) {
            // Night time general icon
            iconId = 'icon-moon';
        }
    } 
    // Special handling for other mandatory activities
    else if (config.isMandatory) {
        if (isDangerousWeather) {
            verdict = 'GO ONLY IF SAFE';
            explanation = `Dangerous weather (${currentWeather.condition}). Only go if it's safe to travel.`;
            iconId = 'icon-storm';
        } 
        else if ((config.checkRain && currentWeather.rainProbability > config.rainThreshold) ||
                (config.checkTemp && currentWeather.temp > config.tempThreshold) ||
                (config.checkUV && currentWeather.uvIndex > config.uvThreshold && isDay)) {
            verdict = 'GO, BE PREPARED';
            const conditions = [];
            
            if (currentWeather.rainProbability > config.rainThreshold) {
                conditions.push(`rain (${Math.round(currentWeather.rainProbability)}%)`);
                iconId = 'icon-rain';
            }
            if (currentWeather.temp > config.tempThreshold) {
                conditions.push(`hot (${currentWeather.temp}°C)`);
                iconId = 'icon-hot';
            }
            if (currentWeather.uvIndex > config.uvThreshold && isDay) {
                conditions.push(`high UV (${currentWeather.uvIndex.toFixed(1)})`);
                iconId = 'icon-sun';
            }
            
            explanation = `Be prepared for ${conditions.join(' and ')}. ${config.name} is still on!`;
        } else if (!isDay) {
            // Night time general icon
            iconId = 'icon-moon';
        }
    }
    // Standard activity logic
    else {
        if (isDangerousWeather) {
            verdict = 'DON\'T GO';
            explanation = `Not safe to go out due to ${currentWeather.condition}.`;
            iconId = 'icon-storm';
        }
        else if (config.checkRain && currentWeather.rainProbability > config.rainThreshold) {
            verdict = 'DON\'T GO';
            explanation = `High chance of rain (${Math.round(currentWeather.rainProbability)}%, ${currentWeather.rainVolume.toFixed(1)}mm) for your ${config.name.toLowerCase()}.`;
            iconId = 'icon-rain';
        } 
        else if (config.checkTemp && currentWeather.temp > config.tempThreshold) {
            verdict = 'WAIT';
            explanation = `It's quite hot (${currentWeather.temp}°C) for your ${config.name.toLowerCase()}.`;
            iconId = 'icon-hot';
        }
        else if (config.checkUV && currentWeather.uvIndex > config.uvThreshold && isDay) {
            verdict = 'WAIT';
            explanation = `High UV index (${currentWeather.uvIndex.toFixed(1)}) for your ${config.name.toLowerCase()}.`;
            iconId = 'icon-sun';
        }
        else if (!isDay) {
            // Night time general icon
            iconId = 'icon-moon';
        }
    }

    updateUI(verdict, explanation, iconId);
}


function updateUI(verdict, message, iconId = 'icon-sun') {
    const verdictText = document.getElementById('verdict-text');
    const verdictIcon = document.getElementById('verdict-icon');
    const explanation = document.getElementById('explanation');
    const weatherTips = document.getElementById('weather-tips');
    
    // Clear previous content
    verdictIcon.innerHTML = '';
    weatherTips.innerHTML = '';
    
    if (verdict === 'loading') {
        verdictText.textContent = 'Checking weather...';
        explanation.textContent = message;
        const loadingIcon = document.getElementById('icon-loading').cloneNode(true);
        loadingIcon.style.display = 'inline-block';
        verdictIcon.appendChild(loadingIcon);
        return;
    }
    
    if (verdict === 'error') {
        verdictText.textContent = 'Error, Please try again';
        explanation.textContent = message;
        const errorIcon = document.getElementById('icon-error').cloneNode(true);
        errorIcon.style.display = 'inline-block';
        verdictIcon.appendChild(errorIcon);
        return;
    }
    
    // Set verdict and explanation
    verdictText.textContent = verdict;
    explanation.textContent = message;
    
    // Set the appropriate icon
    const icon = document.getElementById(iconId);
    if (icon) {
        const iconClone = icon.cloneNode(true);
        iconClone.style.display = 'inline-block';
        verdictIcon.appendChild(iconClone);
    }
    
    // Update weather tips if we have current weather data
    if (currentWeather) {
        const tips = getWeatherTips(currentWeather, currentPurpose);
        
        if (tips.length > 0) {
            const tipsContainer = document.createElement('div');
            tipsContainer.className = 'weather-tips';
            
            tips.forEach(tip => {
                const tipElement = document.createElement('p');
                tipElement.innerHTML = `<i class="fas fa-${tip.icon}"></i> ${tip.text}`;
                tipsContainer.appendChild(tipElement);
            });
            
            weatherTips.appendChild(tipsContainer);
        }
    }
    
    // Add fade-in animation
    const verdictContainer = document.querySelector('.verdict-container');
    verdictContainer.classList.add('fade-in');
    setTimeout(() => {
        verdictContainer.classList.remove('fade-in');
    }, 500);
}

document.addEventListener('DOMContentLoaded', init);
