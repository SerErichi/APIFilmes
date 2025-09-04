const express = require('express')
const app = express()
const port = 3000
const filmes = require("./src/data/filmes.json")
const fs = require('fs/promises')
const path = require('path')

// Caminho absoluto do JSON
const DATA_PATH = path.resolve(__dirname, 'src', 'data', 'filmes.json')


app.use(express.json())

// Funcoes --------------------------------------------------------------------------------------------------------
function nextId(array) {
  // pega o maior id atual e soma 1
  const ids = array.map(f => f.id || 0)
  const max = ids.length ? Math.max(...ids) : 0
  return max + 1
}

// Helper para salvar de forma atômica (tmp + rename)
async function saveFilmes() {
  const tmp = DATA_PATH + '.tmp'
  await fs.writeFile(tmp, JSON.stringify(filmes, null, 2), 'utf8')
  await fs.rename(tmp, DATA_PATH)
}
//-----------------------------------------------------------------------------------------------------------------

// Filmes ---------------------------------------------------------------------------------------------------------

// Lista os filmes
app.get('/filmes', (req, res) => {
  return res.json(filmes)
})

// Adiciona novo filme
app.post('/filmes', (req, res) => {
  try{
    const { titulo, ano, diretor } = req.body
    
    const novo = {
      id: nextId(filmes),
      titulo: titulo ?? null,
      ano: ano ?? null,
      diretor: diretor ?? null,
      reviews: [] 
    }
    
    filmes.push(novo)

    saveFilmes();
    return res.status(201).json(novo)

  }catch(err){
    console.error(err);
    return res.status(500).send("Erro ao tentar salvar");
  }
})

// Atualiza filme existente
app.put('/filmes/:id', (req, res) => {
  const id = req.params.id;
  const {titulo,ano,diretor} = req.body;
  
  const index = filmes.findIndex(filme => filme.id == id);
  
  if(index <= -1)
    return res.status(404).send("Filme não encontrado");

  filmes[index] = {
    ...filmes[index],
    titulo: titulo ?? filmes[index].titulo,
    ano: ano ?? filmes[index].ano,
    diretor: diretor ?? filmes[index].diretor
  }
  
  saveFilmes();
  return res.json(filmes[index]);
})

// Deleta filme
app.delete('/filmes/:id', (req, res) => {
  const id = req.params.id;
  const index = filmes.findIndex(filme=>filme.id == id);

  if(id == -1)
    return res.status(404).send("Filme não encontrado");

  const removido = filmes.splice(index,1);

  saveFilmes();
  return res.json(removido[0]);
})

//-----------------------------------------------------------------------------------------------------------------

// Reviews --------------------------------------------------------------------------------------------------------

// Adicionar Review
app.post('/filmes/:id/review', (req,res) => {
  const id = req.params.id;
  const index = filmes.findIndex(filme=>filme.id == id);

  const {nota,comentario} = req.body;

  if(id == -1)
    return res.status(404).send("Filme não encontrado");
  const n = Number(nota)
  if (!Number.isFinite(n) || n < 0 || n > 5) {
    return res.status(400).json({ message: 'nota deve ser um número entre 0 e 5' })
  }

  const filme = filmes[index];
  const novo_comentario = {
    id: nextId(filme.reviews),
    nota: nota ?? null,
    comentario: comentario ?? null,
    createdAt: new Date().toISOString()
  }
  filme.reviews.push(novo_comentario);
  saveFilmes();
  return res.json(novo_comentario);
})

//-----------------------------------------------------------------------------------------------------------------

// ERRORS ---------------------------------------------------------------------------------------------------------

// ERROR 404
app.use((req, res, next) => {
  res.status(404).send("Sorry can't find that!")
})

// ERROR 500
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).send('Something broke!')
})

// Informacoes API
app.listen(port, () => {
  console.log(`Example app listening on http://localhost:${port}`)
  console.log(filmes)
})
//-----------------------------------------------------------------------------------------------------------------