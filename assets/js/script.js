const pokemonList = document.getElementById("pokemonList");
const carregarMaisButton = document.getElementById("carregarButton");
const maxRecords = 151;
const limit = 10;
let offset = 0;
const pokeApi = {};

class Pokemon {
    number;
    name;
    type;
    types = [];
    photo;
}

async function converterPokeApiDetalhesemPokemon(pokeDetalhis) {
    const pokemon = new Pokemon();
    pokemon.number = pokeDetalhis.id;
    pokemon.name = pokeDetalhis.name;

    const types = pokeDetalhis.types.map((typeSlot) => typeSlot.type.name);
    const [type] = types;

    pokemon.types = types;
    pokemon.type = type;

    // Fallback para imagem se dream_world não existir
    pokemon.photo = pokeDetalhis.sprites.other?.dream_world?.front_default || pokeDetalhis.sprites.front_default || '';
    
    return pokemon;
}

pokeApi.getPokemonDetail = async (pokemonUrl) => {
    try {
        const response = await fetch(pokemonUrl);
        if (!response.ok) throw new Error('Falha ao carregar Pokémon');
        const pokeDetalhis = await response.json();
        return converterPokeApiDetalhesemPokemon(pokeDetalhis);
    } catch (error) {
        console.error('Erro ao carregar detalhes do Pokémon:', error);
        return null; // Retorna null para pular Pokémon com erro
    }
};

pokeApi.getPokemons = async (off = 0, lim = 10) => {
    try {
        const url = `https://pokeapi.co/api/v2/pokemon?offset=${off}&limit=${lim}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Falha ao carregar lista de Pokémon');
        const jsonBody = await response.json();
        const pokemons = jsonBody.results;

        // Busca detalhes em paralelo
        const detailPromises = pokemons.map(p => pokeApi.getPokemonDetail(p.url));
        const pokemonsDetails = await Promise.all(detailPromises);

        // Filtra nulls (erros)
        return pokemonsDetails.filter(p => p !== null);
    } catch (error) {
        console.error('Erro ao carregar Pokémon:', error);
        alert('Erro ao conectar com a API. Verifique sua internet.');
        return [];
    }
};

function converterPokemonEmListas(pokemon) {
    // Capitaliza o primeiro letra de cada tipo
    const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

    return `
        <li class="pokemon ${pokemon.type}">
            <span class="number">#${pokemon.number.toString().padStart(3, '0')}</span>
            <span class="name">${capitalize(pokemon.name)}</span>

            <div class="detail">
                <ol class="types">
                    ${pokemon.types.map((type) => `<li class="type ${type}">${capitalize(type)}</li>`).join('')}
                </ol>

                <img src="${pokemon.photo}"
                     alt="Imagem de ${capitalize(pokemon.name)}, um Pokémon do tipo ${pokemon.types.map(capitalize).join(', ')}"
                     loading="lazy">
            </div>
        </li>
    `;
}

async function carregarPokemonItens(off, lim) {
    // Loading state
    carregarMaisButton.disabled = true;
    carregarMaisButton.textContent = 'Carregando...';
    carregarMaisButton.setAttribute('aria-label', 'Carregando mais Pokémon');

    try {
        const pokemons = await pokeApi.getPokemons(off, lim);
        const newHtml = pokemons.map(converterPokemonEmListas).join('');
        pokemonList.innerHTML += newHtml;

        // Se foi a última página, remove o botão após o load
        if (off + lim >= maxRecords) {
            setTimeout(() => {
                carregarMaisButton.parentElement.removeChild(carregarMaisButton);
            }, 500); // Pequeno delay para feedback visual
        }
    } catch (error) {
        console.error('Erro no carregamento:', error);
    } finally {
        // Reset loading state (exceto se removido)
        if (carregarMaisButton.parentElement) {
            carregarMaisButton.disabled = false;
            carregarMaisButton.textContent = 'Carregar Mais';
            carregarMaisButton.setAttribute('aria-label', 'Carregar mais Pokémon');
        }
    }
}

// Carregamento inicial
carregarPokemonItens(0, limit);

carregarMaisButton.addEventListener("click", () => {
    offset += limit;
    const qtdRecordsWithNexPage = offset + limit;

    if (qtdRecordsWithNexPage >= maxRecords) {
        const novoLimite = maxRecords - offset;
        carregarPokemonItens(offset, novoLimite);
    } else {
        carregarPokemonItens(offset, limit);
    }
});