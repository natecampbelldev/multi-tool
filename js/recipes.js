// Recipe search using TheMealDB (no key required)
(function () {
    const inEl = document.getElementById('recipe-input');
    const btn = document.getElementById('recipe-search');
    const out = document.getElementById('recipes-list');
    const FAV_KEY = 'mt_fav_recipes_v1';

    function loadFavs() { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || {} } catch (e) { return {} } }
    function saveFavs(o) { localStorage.setItem(FAV_KEY, JSON.stringify(o)) }

    // show recipe details in modal
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modal-body');
    const modalClose = document.getElementById('modal-close');
    function showModal(meal) {
        const ingredients = getIngredients(meal).map(i => `<li>${escapeHtml(i)}</li>`).join('');
        modalBody.innerHTML = `
            <h3>${escapeHtml(meal.strMeal)}</h3>
            <div class="muted">${escapeHtml(meal.strArea || '')} · ${escapeHtml(meal.strCategory || '')}</div>
            <img src="${escapeHtml(meal.strMealThumb)}" alt="${escapeHtml(meal.strMeal)}">
            <div class="ingredients"><strong>Ingredients</strong><ul>${ingredients}</ul></div>
            <pre>${escapeHtml(meal.strInstructions || '')}</pre>
        `;
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
    }
    function hideModal(){ modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); }
    modalClose.addEventListener('click', hideModal);
    modal.addEventListener('click', (e)=>{ if(e.target===modal) hideModal() });

    function renderMeals(meals) {
        out.innerHTML = '';
        if (!meals) { out.textContent = 'No recipes found'; return }
        const grid = document.createElement('div'); grid.className = 'recipes-grid';
        const favs = loadFavs();
        meals.forEach(m => {
            const d = document.createElement('div'); d.className = 'recipe';
            const img = document.createElement('img'); img.src = m.strMealThumb;
            const info = document.createElement('div');
            const title = document.createElement('h3'); title.textContent = m.strMeal;
            const viewBtn = document.createElement('button'); viewBtn.textContent = 'View'; viewBtn.className='btn-primary'; viewBtn.addEventListener('click', ()=> showModal(m));
            const favBtn = document.createElement('button'); favBtn.innerHTML = '★'; favBtn.className='btn-accent';
            favBtn.style.opacity = favs[m.idMeal] ? '1' : '0.65';
            favBtn.addEventListener('click', ()=>{
                const f = loadFavs();
                if(f[m.idMeal]){ delete f[m.idMeal]; favBtn.style.opacity='0.65' } else { f[m.idMeal] = true; favBtn.style.opacity='1' }
                saveFavs(f);
            });
            info.appendChild(title); info.appendChild(viewBtn); info.appendChild(favBtn);
            d.appendChild(img); d.appendChild(info); grid.appendChild(d);
        })
        out.appendChild(grid);
    }

    function getIngredients(m) {
        const items = [];
        for (let i = 1; i <= 20; i++) {
            const iName = m[`strIngredient${i}`]; const iMeasure = m[`strMeasure${i}`];
            if (iName && iName.trim()) items.push(`${iMeasure || ''} ${iName}`.trim())
        }
        return items;
    }

    function escapeHtml(s){ if(!s) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') }

    async function search(q) {
        out.textContent = 'Loading...';
        const u = `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`;
        const r = await fetch(u); const j = await r.json(); renderMeals(j.meals);
    }

    async function fetchMealById(id){
        const u = `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(id)}`;
        try{ const r = await fetch(u); const j = await r.json(); return j.meals && j.meals[0]; }catch(e){ return null }
    }

    // Render favorites view showing meal names (fetches details by id)
    async function renderFavorites(){
        const favContainer = document.getElementById('favorites-list');
        const favs = loadFavs(); const ids = Object.keys(favs || {});
        if(!ids.length){ favContainer.textContent = 'No favorites yet.'; return }
        favContainer.textContent = 'Loading favorites...';
        const meals = await Promise.all(ids.map(id=>fetchMealById(id)));
        favContainer.innerHTML = '';
        const grid = document.createElement('div'); grid.className='recipes-grid';
        meals.filter(Boolean).forEach(m=>{
            const d = document.createElement('div'); d.className='recipe';
            const img = document.createElement('img'); img.src = m.strMealThumb;
            const info = document.createElement('div');
            const title = document.createElement('h3'); title.textContent = m.strMeal;
            const viewBtn = document.createElement('button'); viewBtn.textContent='View'; viewBtn.className='btn-primary'; viewBtn.addEventListener('click', ()=> showModal(m));
            const removeBtn = document.createElement('button'); removeBtn.textContent='Remove'; removeBtn.addEventListener('click', ()=>{
                const f = loadFavs(); delete f[m.idMeal]; saveFavs(f); renderFavorites();
            });
            info.appendChild(title); info.appendChild(viewBtn); info.appendChild(removeBtn);
            d.appendChild(img); d.appendChild(info); grid.appendChild(d);
        });
        favContainer.appendChild(grid);
    }

    // When the Favorites nav button is clicked, render favorites.
    const favNavBtn = document.querySelector('[data-view="favorites"]');
    if(favNavBtn) favNavBtn.addEventListener('click', ()=> renderFavorites());

    btn.addEventListener('click', () => { const q = inEl.value.trim(); if (!q) return; search(q) });
    inEl.addEventListener('keyup', (e) => { if (e.key === 'Enter') btn.click() });
})();
