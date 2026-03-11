// Small router between sections
document.addEventListener('DOMContentLoaded', () => {
    const buttons = document.querySelectorAll('.nav button');
    function show(view) {
        document.querySelectorAll('.view').forEach(s => s.classList.add('hidden'));
        document.getElementById(view).classList.remove('hidden');
        buttons.forEach(b => b.classList.toggle('active', b.dataset.view === view));
    }
    buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
    // initial
    show('todo');
});
