import { mount } from './entry'
const mode = new URLSearchParams(window.location.search).get('mode') === 'stand' ? 'stand' : 'demo'
mount(document.getElementById('app')!, { basePath: '/', mode })
