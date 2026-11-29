(() => {
    "use strict";

    const containers = {
        noticias: document.getElementById("news-list"),
        eventos: document.getElementById("events-list"),
        publicacoes: document.getElementById("publications-list")
    };
    const search = document.getElementById("news-search");
    const category = document.getElementById("news-category");
    let items = [];

    const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);

    const formatDate = value => {
        if (!value) return "Data não informada";
        const date = new Date(value + "T12:00:00");
        return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit", month: "long", year: "numeric"
        }).format(date);
    };

    const card = item => {
        const color = item.section === "eventos" ? "success" : item.section === "publicacoes" ? "danger" : "primary";
        const extra = item.time ? `<p class="small text-muted mb-0"><i class="bi bi-clock"></i> ${escapeHtml(item.time)}</p>` : "";
        return `
            <div class="col-md-6 col-lg-4">
                <article class="card border-0 shadow-sm news-card">
                    <div class="card-body p-4">
                        <span class="badge bg-${color} mb-3 align-self-start">${escapeHtml(item.category || "Atuária")}</span>
                        <small class="text-muted d-block mb-2 news-meta">${escapeHtml(formatDate(item.date))} ${item.source ? " | " + escapeHtml(item.source) : ""}</small>
                        <h5 class="card-title fw-bold">${escapeHtml(item.title)}</h5>
                        <p class="card-text text-muted">${escapeHtml(item.summary || "")}</p>
                        ${extra}
                    </div>
                    <div class="card-footer bg-white border-0 p-4 pt-0">
                        <a class="btn btn-outline-${color} w-100" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                            ${item.section === "eventos" ? "Informações e inscrições" : item.section === "publicacoes" ? "Acessar publicação" : "Ler notícia"}
                            <i class="bi bi-arrow-up-right"></i>
                        </a>
                    </div>
                </article>
            </div>`;
    };

    const render = () => {
        const term = (search.value || "").trim().toLocaleLowerCase("pt-BR");
        const selectedCategory = category.value;
        const filtered = items.filter(item => {
            const text = [item.title, item.summary, item.source, item.category].join(" ").toLocaleLowerCase("pt-BR");
            return (!term || text.includes(term)) && (!selectedCategory || item.category === selectedCategory);
        });

        Object.entries(containers).forEach(([section, container]) => {
            const sectionItems = filtered.filter(item => item.section === section);
            container.innerHTML = sectionItems.length
                ? sectionItems.map(card).join("")
                : '<div class="col-12"><div class="news-empty">Nenhum conteúdo encontrado nesta seção com os filtros selecionados.</div></div>';
        });
    };

    const load = async () => {
        try {
            const response = await fetch("data/noticias.json", { cache: "no-store" });
            if (!response.ok) throw new Error("Não foi possível carregar o arquivo de notícias.");
            const data = await response.json();
            items = Array.isArray(data.items) ? data.items : [];
            items.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
            const updated = document.getElementById("last-updated");
            if (updated) updated.textContent = data.updated_at
                ? "Atualizado em " + formatDate(data.updated_at.slice(0, 10))
                : "Conteúdo revisado pela equipe do Portal Halley";

            const categories = [...new Set(items.map(item => item.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
            categories.forEach(name => {
                const option = document.createElement("option");
                option.value = name;
                option.textContent = name;
                category.appendChild(option);
            });
            render();
        } catch (error) {
            Object.values(containers).forEach(container => {
                container.innerHTML = '<div class="col-12"><div class="news-empty">Não foi possível carregar o conteúdo neste momento. Tente atualizar a página mais tarde.</div></div>';
            });
            console.error("Portal Halley:", error);
            const updated = document.getElementById("last-updated");
            if (updated) updated.textContent = "Falha ao carregar atualização";
        }
    };

    search.addEventListener("input", render);
    category.addEventListener("change", render);
    load();
})();
