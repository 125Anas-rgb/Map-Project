'use strict';

const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const containerCompletedWorkouts = document.querySelector(
  '.completed-workouts',
);
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');
const root = document.documentElement;
let map;
let mapEvent;
// let completedState = false;
let markState = false;
let line;

class Workout {
  //public fields
  date = new Date();
  id = (Date.now() + '').slice(-10);

  //adding properties common on both child
  constructor(distance, duration, coords) {
    this.coords = coords;
    this.distance = distance;
    this.duration = duration;
  }

  newDescription() {
    // prettier-ignore
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    this.description = `${this.type[0].toUpperCase()}${this.type.slice(1).toLowerCase()} on ${months[this.date.getMonth()]}   ${this.date.getDate()}`;
  }
}

class Running extends Workout {
  //public fields (available to all instances)
  type = 'running';
  constructor(distance, duration, coords, cadence) {
    //from workout
    super(distance, duration, coords);
    this.cadence = cadence;
    this.clacPace();
    this.newDescription();
  }

  clacPace() {
    //min/km
    this.pace = this.duration / this.distance;
    return this.pace;
  }
}

class Cycling extends Workout {
  //public fields (available to all instances)
  type = 'cycling';
  constructor(distance, duration, coords, elevationGain) {
    //from workout
    super(distance, duration, coords);
    this.elevationGain = elevationGain;
    this.clacSpeed();
    this.newDescription();
  }
  clacSpeed() {
    //min/km
    this.speed = this.distance / (this.duration / 60);
    return this.speed;
  }
}

class App {
  //private felids
  #map;
  #mapEvent;
  #userCoords;
  #workouts = [];
  #completedWorkouts = [];
  #markers = new Map();
  #lines = new Map();

  //trigerred together with class
  constructor() {
    this._getPosition();
    form.addEventListener('submit', this._newWorkout.bind(this));
    inputType.addEventListener('change', this._toggleElevationField.bind(this));
    containerWorkouts.addEventListener('click', this.movpopup.bind(this));
    containerCompletedWorkouts.addEventListener(
      'click',
      this.movpopup.bind(this),
    );
    this.getStorage();
    this.getStorageCompleted();
  }

  _getPosition() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        this._loadMap.bind(this),
        function () {
          alert('Could not access your location');
        },
      );
    }
  }

  _loadMap(position) {
    const { longitude } = position.coords;
    const { latitude } = position.coords;
    this.#userCoords = [latitude, longitude];
    this.#map = L.map('map').setView(this.#userCoords, 13);

    const goldIcon = new L.Icon({
      iconUrl:
        'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-gold.png',
      shadowUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41], // standard Leaflet marker size
      iconAnchor: [12, 41], // point of the icon which will correspond to marker's location
      popupAnchor: [1, -34], // point from which the popup should open relative to the iconAnchor
      shadowSize: [41, 41], // size of the shadow
    });

    L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '&copy; Google Maps',
    }).addTo(this.#map);

    L.marker([latitude, longitude], { icon: goldIcon })
      .addTo(this.#map)
      .bindPopup('Your Location')
      .openPopup();
    this.#map.on('click', this._showForm.bind(this));

    this.#workouts.forEach(workout => {
      this.markerRenderer(workout);
      this.lineRenderer(workout, 'blue');
    });

    this.#completedWorkouts.forEach(workout => {
      this.markerRenderer(workout, (markState = true));
      this.lineRenderer(workout, 'green');
    });
  }

  _showForm(mapE) {
    this.#mapEvent = mapE;
    form.style.display = 'grid';
    form.classList.remove('hidden');
    inputDistance.focus();
  }

  _toggleElevationField() {
    inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
    inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
  }

  _newWorkout(e) {
    //very useful to create small helper functions to solve complex logic
    const validateInputs = (...inputs) =>
      inputs.every(inp => Number.isFinite(inp));
    const allPositive = (...inputs) => inputs.every(inp => inp > 0);
    e.preventDefault();

    //getting data
    const { lat, lng } = this.#mapEvent.latlng;
    const type = inputType.value;
    const duration = +inputDuration.value;
    const distance = +inputDistance.value;
    let workout;

    //VALIDATING INPUTS
    if (type === 'running') {
      const cadence = +inputCadence.value;
      if (
        !validateInputs(distance, duration, cadence) ||
        !allPositive(distance, duration, cadence)
      ) {
        return alert('Inputs has to be a positive number');
      }
      workout = new Running(distance, duration, [lat, lng], cadence);
    }

    if (type === 'cycling') {
      const elevation = +inputElevation.value;
      if (
        !validateInputs(distance, duration, elevation) ||
        !allPositive(distance, duration)
      ) {
        return alert('Inputs has to be a positive number');
      }
      workout = new Cycling(distance, duration, [lat, lng], elevation);
    }
    console.log(workout);

    this.#workouts.push(workout);

    this.markerRenderer(workout);

    this.lineRenderer(workout, 'blue');

    this.formRenderer(workout, containerWorkouts);

    this.hideForm();

    this.storage();

    this.#map.setView(workout.coords, 13, {
      animate: true,
      pan: {
        duration: 2,
      },
    });
    //creating marker
    //getting lat lng properties from mapEvent.latlng object

    //setting marker to that coordinates
  }

  lineRenderer(workout, color) {
    const line = L.polyline([this.#userCoords, workout.coords], {
      color: `${color}`,
      weight: 4,
      opacity: 0.7,
      dashArray: '10, 10', // Makes it a dashed line
    }).addTo(this.#map);

    // Adjust map zoom to fit both points perfectly
    this.#map.fitBounds(line.getBounds());

    this.#lines.set(workout.id, line);
  }

  markerRenderer(workout, markState) {
    // Create the green icon instance
    const greenIcon = new L.Icon({
      iconUrl:
        'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    if (!markState) {
      const marker = L.marker(workout.coords)
        .addTo(this.#map)
        .bindPopup(
          L.popup({
            maxWidth: 250,
            minWidth: 100,
            autoClose: false,
            closeOnClick: false,
            className: `${workout.type}-popup`,
          }),
        )
        .setPopupContent(`${workout.description}`)
        .openPopup();

      this.#markers.set(workout.id, marker);
    }

    // Pass the greenIcon into the marker options
    if (markState) {
      const marker = L.marker(workout.coords, { icon: greenIcon })
        .addTo(this.#map)
        .bindPopup(
          L.popup({
            maxWidth: 250,
            minWidth: 100,
            autoClose: false,
            closeOnClick: false,
            className: `${workout.type}-popup`,
          }),
        )
        .setPopupContent(`${workout.description}`)
        .openPopup();
      this.#markers.set(workout.id, marker);
    }
  }

  formRenderer(workout, container) {
    let html = `<li class="workout workout--${workout.type}" data-id=${workout.id}>
          <h2 class="workout__title">${workout.description}</h2>
          <div class="workout__details">
            <span class="workout__icon">${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'}</span>
            <span class="workout__value">${workout.distance}</span>
            <span class="workout__unit">km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">⏱</span>
            <span class="workout__value">${workout.duration}</span>
            <span class="workout__unit">min</span>
          </div>
          `;

    if (workout.type === 'running') {
      html += `
          <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.pace.toFixed(1)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">${workout.cadence}</span>
            <span class="workout__unit">spm</span>
          </div>
          <div class="workout__buttons">
            <span class="workout__complete"><button>Mark as Complete</button></span>
            <span class="workout__edit"><button>Edit</button></span>
            <span class="workout__delete"><button>Delete</button></span>
          </div>
        </li>`;
    }
    if (workout.type === 'cycling') {
      html += `
          <div class="workout__details">
            <span class="workout__icon">⚡️</span>
            <span class="workout__value">${workout.speed.toFixed(1)}</span>
            <span class="workout__unit">min/km</span>
          </div>
          <div class="workout__details">
            <span class="workout__icon">🦶🏼</span>
            <span class="workout__value">${workout.elevationGain}</span>
            <span class="workout__unit">spm</span>
          </div>
           <div class="workout__buttons">
            <span class="workout__complete"><button>Mark as Complete</button></span>
            <span class="workout__edit"><button>Edit</button></span>
            <span class="workout__delete"><button>Delete</button></span>
          </div>
        </li>`;
    }

    container.insertAdjacentHTML('beforeend', html);

    if (container === containerCompletedWorkouts) {
      const newWorkoutEl = container.lastElementChild;
      newWorkoutEl.style.backgroundColor = 'var(--color-brand--2)';
      newWorkoutEl.querySelector('.workout__edit').classList.add('hidden');
      newWorkoutEl.querySelector('.workout__complete').classList.add('hidden');
      newWorkoutEl.querySelector('.workout__delete').style.marginLeft = '-50px';
      const com = document.createElement('div');
      com.innerHTML = '<h2>Successfully Completed ✅</h2>';
      com.style.whiteSpace = 'nowrap';
      com.style.marginTop = '5px';

      newWorkoutEl.append(com);
    }
  }

  completeWorkout(workout) {
    markState = true;

    // completedState = true;
    this.#markers.get(workout.id)?.remove();
    this.#lines.get(workout.id)?.remove();

    this.#markers.delete(workout.id);
    this.#lines.delete(workout.id);

    //adding in completed workout
    this.#completedWorkouts.push(workout);
    //adding in page
    this.formRenderer(workout, containerCompletedWorkouts);
    //to change its color
    this.lineRenderer(workout, 'green');
    this.markerRenderer(workout, (markState = true));
    //adding in local storage
    localStorage.setItem(
      'completedWorkouts',
      JSON.stringify(this.#completedWorkouts),
    );

    //removing from normal workout
    this.#workouts = this.#workouts.filter(w => w.id !== workout.id);
    //updating localstorage
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
    //removing from page
    const workoutEl = document.querySelector(`[data-id='${workout.id}']`);
    workoutEl?.remove();
  }

  editWorkout(workout) {
    // this.#mapEvent = workout;
    form.classList.remove('hidden');
    //getting same values from workout
    inputDistance.value = workout.distance;
    inputDuration.value = workout.duration;
    inputType.value = workout.type;
    //
    workout.type === 'running'
      ? (inputCadence.value = workout.cadence)
      : (inputElevation.value = workout.elevationGain);
    inputDistance.focus();
    //creating new button
    const save = document.createElement('div');
    save.innerHTML = `<button class='workout__save'>Save</button>`;
    form.append(save);
    form.style.height = '11rem';

    //removing old workout
    this.#workouts = this.#workouts.filter(w => w.id !== workout.id);
    //updating localstorage
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
    //removing from page
    const workoutEl = document.querySelector(`[data-id='${workout.id}']`);
    workoutEl?.remove();
  }

  saveWorkout(workout) {
    form.classList.add('hidden');
    this.#workouts.push(workout);
    this.formRenderer(workout, containerWorkouts);
    this.storage();
  }

  deleteWorkout(workout) {
    // markState = false;
    //removing
    this.#workouts = this.#workouts.filter(w => w.id !== workout.id);
    //updating localstorage
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
    //removing from page
    const workoutEl = document.querySelector(`[data-id='${workout.id}']`);
    workoutEl?.remove();

    this.#markers.get(workout.id)?.remove();
    this.#lines.get(workout.id)?.remove();

    this.#markers.delete(workout.id);
    this.#lines.delete(workout.id);
  }

  deleteWorkoutComplete(workout) {
    markState = false;
    //removing
    this.#completedWorkouts = this.#completedWorkouts.filter(
      w => w.id !== workout.id,
    );
    //updating localstorage
    localStorage.setItem(
      'completedWorkouts',
      JSON.stringify(this.#completedWorkouts),
    );
    //removing from page
    const workoutEl = document.querySelector(`[data-id='${workout.id}']`);
    workoutEl?.remove();
    this.#markers.get(workout.id)?.remove();
    this.#lines.get(workout.id)?.remove();

    this.#markers.delete(workout.id);
    this.#lines.delete(workout.id);
  }

  hideForm() {
    form.style.display = 'none';
    form.classList.add('hidden');
    //so that hidden animation doesnt run after 1 second
    setTimeout(() => (form.style.display = 'grid'), 1000);
    inputDistance.value =
      inputDuration.value =
      inputCadence.value =
      inputElevation.value =
        '';
  }

  movpopup(e) {
    //finding nearest child
    const workoutEl = e.target.closest('.workout');
    console.log(workoutEl);
    if (!workoutEl) return;

    const workout = this.#workouts.find(work => {
      return work.id === workoutEl.dataset.id;
    });

    const completedWorkout = this.#completedWorkouts.find(work => {
      return work.id === workoutEl.dataset.id;
    });

    const isCompleted = workoutEl.closest('.completed-workouts');

    if (e.target.closest('.workout__complete')) {
      this.completeWorkout(workout);
    }

    if (e.target.closest('.workout__edit')) {
      this.editWorkout(workout);
    }

    if (e.target.closest('.workout__delete')) {
      if (isCompleted) {
        this.deleteWorkoutComplete(completedWorkout);
      } else {
        this.deleteWorkout(workout);
      }
    }

    if (e.target.closest('.workout__save')) {
      this.saveWorkout(workout);
    }

    if (isCompleted) {
      this.#map.setView(completedWorkout.coords, 13, {
        animate: true,
        pan: {
          duration: 2,
        },
      });
    } else {
      this.#map.setView(workout.coords, 13, {
        animate: true,
        pan: {
          duration: 2,
        },
      });
    }
  }

  storage() {
    localStorage.setItem('workouts', JSON.stringify(this.#workouts));
  }

  getStorage() {
    const data = JSON.parse(localStorage.getItem('workouts'));
    if (!data) return;
    this.#workouts = data;
    this.#workouts.forEach(workout => {
      this.formRenderer(workout, containerWorkouts);
    });
  }

  getStorageCompleted() {
    const data = JSON.parse(localStorage.getItem('completedWorkouts'));
    if (!data) return;
    this.#completedWorkouts = data;
    this.#completedWorkouts.forEach(workout => {
      this.formRenderer(workout, containerCompletedWorkouts);
    });
  }
}

const app = new App();

let idC = 0;
