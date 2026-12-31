# Mapa do código (gerado por `node testes-automaticos/mapa.js`; não editar à mão)

Para que serve: achar em segundos onde mora cada mecânica antes de mexer. Primeiro a tabela das decisões (uma decisão, uma função), depois cada script seção por seção, com as linhas e as funções declaradas.
As seções do monitor ainda estão na ordem em que foram escritas (por versão), não por mecânica. A reorganização por mecânica é feita aos poucos, uma mecânica por commit, e este mapa acompanha sozinho.

## Onde mora cada decisão

| Script | Decisão | Função (linha) |
|---|---|---|
| monitor | Compra em Gemas: função central de lance, com a trava única de gasto | `agendarLance` (6790) |
| monitor | Compra de reforço do PvP | `reforcoComprar` (2169) |
| monitor | Compra feita por uma conta extra | `compraDaExtra` (6167) |
| monitor | Torre Eterna: entrar hoje ou não (uma vez por dia, com token; pedido dela de 19/12) e a entrada passo a passo, esperando o Centro valer (21/12) | `torreEntra` (9044), `torreCuidar` (9246), `torreEntrada` (9135) |
| monitor | Torre Eterna: volta para a caça (inicial em campo direto, sem Centro e sem mexer na equipe; decisões dela de 22/12 22h25 e 22h30) | `torreVoltar` (9082), `torreVoltaPasso` (9081) |
| monitor | Torre Eterna: escolha do bônus entre andares (defesa no comum, cura depois do chefe) | `torreOpcao` (9052) |
| monitor | Torre Eterna: quem luta (em todo andar, a melhor troca de tipo contra os selvagens dele, pesada pela vida; decisão dela de 20/12 19h14) e quem pode lutar (trava de 5 níveis) | `torreQuemLuta` (9053), `torreInimigos` (9035), `torrePodeLutar` (9043), `torreTrocas` (9061) |
| monitor | Prey: próximo passo da cartela do dia (roletada paga em Coins até 20 mi na principal, ou escolha; pedido dela de 19/12) | `preyPasso` (8881), `preyAvancar` (8895) |
| monitor | Prey: regiões da cartela (a da caça mais Kalos, antes da roleta grátis; igual nas quatro contas, 23/12) | `preyRegioesBoas` (8970), `preyCuidar` (8975) |
| monitor | Prey: troca de caça nas extras, a conta (simulação no relatório, sem trocar; decisões dela de 23/12) | `preyTrocaConta` (8940), `preyTrocaSimular` (8949), `cacaMedir` (8945) |
| monitor | Trava da revenda (estoque, freio e teto de 2 da mesma espécie por conta) | `travaRevenda` (1913), `contasCheiasDaEspecie` (1859) |
| monitor | Quem fica fora de uma compra comum (teto da espécie e conta escoando o estoque) | `foraDaCompraComum` (1912) |
| monitor | Freio de compras: o que passa em cada modo (tudo, erro grosseiro, shiny) | `freioBarra` (1840), `freioModo` (1835) |
| monitor | Aviso de saques acima dos depósitos (saúde do jogo) | `avisoSaqueMaior` (7434) |
| monitor | Item para revenda: travas de preço atrasado e do freio em erro grosseiro | `itemBarra` (4956), `regraItem` (4961) |
| monitor | Dia de boost do Passe: ordem de Shiny Boost à Twitch e até quando vale a Beast Ball | `twitchShiny` (8386), `fimDoBoostDaBeast` (8470), `cuidarDaBeast` (8471) |
| monitor | Trilha de shiny: teto da faixa (freio e teste do shiny de giro), caso forte e fatia do saldo | `simFaixaTeto` (7117), `shinyForte` (7118), `simDegrau` (7126) |
| monitor | Giro do shiny: classe da espécie, coeficientes (giro e mercado) e vaga em aberto (lento e teste) | `shinyGiro` (7137), `shinyLentoAberto` (7145), `giroTeste` (7135) |
| monitor | Conta escoando o estoque: quem entra na lista e quando sai (uma vez só, 10/12) | `escoarLigar` (1881), `escoarConferir` (1890), `estoqueDaConta` (1868) |
| monitor | Estoque de item para uso dela (Boss Token: 6 a até 6 Gemas, a 4 ou menos até 20, decisão de 19/12; Key Fragment) | `estoqueFalta` (4998), `alvoDoEstoque` (4997), `tetoDoEstoque` (4980) |
| monitor | Preço de um anúncio (preço único) | `precoUnico` (1273) |
| monitor | Descida sozinha no piso (20% a cada 12 h, sem pergunta, 18/12) | `descidaNoPiso` (5569) |
| monitor | Mensagem de reanúncio (anúncio que venceu e voltou ao Mercado, 18/12) | `textoReanuncio` (5322) |
| monitor | Aviso de bônus acabando só com o que fazer (18/12) | `boostPedeAcao` (8379) |
| monitor | Aviso de Depot e Coleção perto do teto (18/12) | `lotacaoAviso` (4413) |
| monitor | Pergunta com botão que vale depois da recarga (18/12) | `proporGuardar` (5253), `propostaGuardada` (5258) |
| monitor | Custo do item vendido sem as unidades gastas em fabricação (18/12) | `itensGastos` (5860), `custoFifoItem` (5865) |
| monitor | Aviso da janela de verificação de humano do jogo (nunca clica, 18/12) | `humanoPasso` (6718), `humanoNaTela` (6706), `humanoVigia` (6727) |
| monitor | Aviso de extra sem sinal (não acusa conta quando nenhuma grava no GitHub, 18/12) | `extrasSemSinal` (6742), `vigiaExtras` (6761) |
| monitor | Teto de gasto da IA por ciclo do crédito e comando ia (18/12) | `iaLigada` (953), `gastoCiclo` (933), `iaCiclo` (928), `comandoIa` (944) |
| monitor | Correção do modelo de preço pelo mercado recente (por faixa de nível e potência, 16/12) | `v3DriftFatores` (1191), `v3DriftSeg` (1190), `v3DriftCalc` (1198) |
| monitor | Mudança de preço de anúncio (escada) | `ajustarPrecos` (5650), `mudarAuto` (5610), `mudarPreco` (5360) |
| monitor | Descida do shiny comprado para revenda | `descidaShiny` (5633) |
| monitor | Anúncio automático das compras das extras e quem sobe na vaga | `v3AnunciarComprasExtras` (6563), `quemSobeNaVaga` (6420) |
| monitor | Troca de caça e de pokemon ativo | `comandoHunt` (5935), `acharHunt` (5894), `trocarCaca` (5914), `trocarLutadorEHunt` (5926) |
| monitor | Valor de uma hunt para o conselheiro | `valorHunt` (9328), `effHunt` (9345) |
| monitor | Mensagem no Telegram (toda mensagem sai por aqui) | `enviar` (443) |
| monitor | Pergunta com botões de sim e não | `propor` (5264) |
| monitor | Comandos que ela manda pelo Telegram | `tgComando` (1524) |
| monitor | Relatório para o GitHub | `ghRelatorio` (2763), `baixarArquivoCom` (2793), `ghSubir` (2730) |
| monitor | Exportar a pedido dela, com o placar do PvP Mensal lido na hora | `exportarPedido` (4898), `pvpMensalRelatorio` (4892) |
| monitor | Ovos na chocadeira: pôr, tentar de novo e religar | `cuidarOvos` (4582), `ovoDepoisDaFalha` (4574), `comandoOvos` (4575) |
| monitor | Painel das 4 contas | `v3Painel` (7700) |
| monitor | Rotina da madrugada (saúde do jogo, wiki, faixas do PvP) | `v3NoiteComecar` (7442), `v3NoiteFase` (7451), `v3NoiteWiki` (7484) |
| monitor | Censo dos shiny do servidor | `censoComecar` (7395) |
| monitor | Lembretes da Loja: Pacote de Suprimentos e Passe Premium | `lembrarDaLoja` (8550), `avisoSuprimentos` (8531), `avisoPremium` (8542) |
| monitor | Site pokeidleguide.io a cada 2 dias: guias com as imagens, calculadoras só quando mudam, e Mercado | `guiasLer` (7601), `guiasMudancas` (7581), `guiasMensagem` (7595), `espelhoLer` (7667) |
| lives | Resgate automático de XP (Twitch e Kick) | `autoXp` (1941) |
| vigia | Valor de um shiny: modelo × giro da espécie × desconto de mercado × fator do IV de ataque (uma função para o aviso, a mensagem de compra e o relatório, 31/12) | `valorShiny` (462), `fatorIvShiny` (456), `papelDaFicha` (448) |
| vigia | Aviso de shiny para ela comprar (IA mais valor de shiny, como a trilha do monitor; até 40% da menor estimativa, 25% abaixo de 1.500; conferência de 10 s; só aviso) | `shinyDecide` (501), `shinyCandidato` (485), `dossieShiny` (491) |
| vigia | Giro da espécie de shiny (gira, média, lenta) e o que a principal publica para as extras | `shinyGiro` (405), `apoioTxt` (543), `usarApoio` (550) |
| vigia | Mensagem de compra do Radar (uma por compra, duas linhas, 31/12) | `textoCompra` (105) |
| vigia | Preço de item pelo bloco de anúncios liberados (um número só, igual nas 4 contas) | `conselhoItem` (790), `anotarFaixa` (782) |
| vigia | Aviso de teto do Radar sem folga (só a principal, uma vez por dia) | `tetosRadar` (833) |
| vigia | Pedidos de leitura que o vigia pode mandar ao jogo (nenhum outro sai) | `pedidoDeLeitura` (352), `agendaLeitura` (600) |
| vigia | Teto de gasto da IA por ciclo do crédito | `iaGasto` (518), `iaLigada` (1055) |
| vigia | Aviso da janela de verificação de humano (nunca clica) | `humanoPasso` (525), `humanoNaTela` (1081) |
| vigia | Aviso do seletor da Outland abaixo da mais alta liberada pelo nível (só aviso, escada do próprio jogo, 31/12) | `seletorOutland` (268), `guardarOutland` (264) |

## pokeidle-monitor.user.js (versão 2.150.0, 9767 linhas, 59 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 54 | cabeçalho e começo do script | bombaTempo, setInterval, setTimeout, clearTimeout |
| 55 a 335 | CONFIGURAÇÃO | TELEGRAM_TOKEN, estoqueTetoPct, patGeral, geralMaxCompra, testeMaxCompra, resolverSistema, geralFeat, ajustarGeral, modeloGeral, preverGeral, semExtra, candidatoGeral, distShiny, sujasShiny, realShiny, pedirShinys, varrerShinys, contarShinys, recebeuShinyLista, pvpTimesLog, pvpParesLog, pvpPartidaEvento, pvpPartidaInteira, pvpHistoricoEvento, $, num, visivel, fmt |
| 336 a 366 | leitura da tela | lerChip, ler |
| 367 a 395 | bônus com hora para acabar | lerBoosts |
| 396 a 415 | esconde os avisos "CAPTURA REALIZADA" do Sniper (ele confunde as capturas da hunt com compras) | ehAvisoCaptura, esconderAvisos, observarAvisos |
| 416 a 549 | envio | importante, salvarPendentes, horaCurta, anotarFalha, falhasTexto, enviar, proximo, avisoLocal, comChatId, somMudoLigar, somMudoEstado, marcarClique, foiVoce, avisar |
| 550 a 581 | estado guardado (não repete aviso depois de recarregar) | agoraMs, rotuloFn, marcarTempo, tempoTexto, est, salvar, horasRestantes |
| 582 a 605 | Mercado (anúncios que o jogo já recebe; o script ponte repassa) | hora, precoTxt, descr, linha, dec, usd, emGemas, faixaNivel, semInfladas, quantil |
| 606 a 921 | vendas ao vivo (Histórico global do Mercado, com a ficha completa de cada pokemon vendido) | indexar, ehMarcado, nomeLimpo, nomesParecidos, mesmaFicha, marcarSalto, nomeItemDe, guardarVendaItem, medianaDe, precosItensAbrir, refItemDias, precoItemDia, guardarPrecosItens, medianasDoItem, sacrificioTeto, sacrificioOlhar, sacrificioChegou, sacrificioTexto, precosItensTexto, guardarVendasItens, guardarVenda, guardarVendaCoins, guardarVendasCoins, real, guardarVendas, pedirAoJogo, pedirHistorico, pedirLonga, textoCargaLonga, recebeuHistorico, grupoP, maisParecidas, resumoEspecie, proximaVitrine, pedirAnuncios, recebeuVitrine |
| 922 a 1013 | IA (Claude pela API, com os créditos do plano Max) | iaTeto, iaCicloDia, iaCiclo, cicloAtual, gastoCiclo, iaTipo, iaTexto, comandoIa, iaLigada, avisoIa, sistemaIA, perguntarIA, perguntarIA1 |
| 1014 a 1162 | comandos pelo Telegram (2.3.6) | semAcento, numBr, lerFicha, lerPedidoTexto, acharEspecie, taxaPokemon, liquido, liquidoItem, gemasTxt, lucroCurto, lucroOuPrejuizo, fichaTxt, dec3, pertoNivel, eleMesmo, corteAlto, semAltas, parecidasDe, compsItens, compsFaixa, xDe, ajustarModelo, modeloEspecie, confDe, basePreco |
| 1163 a 1779 | 2.11.37: modelo novo de preço (aprovado por ela em 19/11) | usarModeloNovo, arvoreNovo, v3DriftSeg, v3DriftFatores, v3DriftCalc, v3DriftTexto, preverNovo, preverNovoCru, fatorIvAtaque, basePrecoModelo, basePrecoModelo0, precoUnico, precoUnicoTxt, baixarModeloNovo, textoModeloNovo, responderPrecoCom, lerTopo, topoProximo, topoEvento, comprarAnuncio, pedirCompraAnuncio, ordemAberta, esperarChegada, ordemPaga, ordemDoPokemon, origemDaCompra, pedirLives, juntarAtivoEHunt, tgComando, naoEntendi, comandoColecao, interpretar, comandoAtrasado, tgPulso, tgSouEu, tgLer |
| 1780 a 1791 | relatório (o que aconteceu com cada candidato; não gera mensagem) | registrar, pctTxt |
| 1792 a 2000 | triagem: o óbvio vai direto para o lance; a dúvida vai para a IA | temSaldo, ehDeExtra, estoqueRevenda, folgaEstoque, lucroMinCoins, lucroMinimo, pessimistaMinimo, classeCompra, classeFinal, vagas, freioModo, freioShiny, freioErroPct, freioBarra, freioTexto, tetoEspecie, especieDoNome, contasCheiasDaEspecie, contasEscoando, estoqueDaConta, contaEscoou, escoarTexto, escoarLigar, escoarConferir, foraDaCompraComum, travaRevenda, classificar, fimMesPvp, valorDeSaida, vigiaManual, vigiaComprou, nomeVig, olharVigiaManual, comandoVigiar |
| 2001 a 2238 | Ordens de reforço do PvP (2.52.0, 2/12/2026; pedido dela de 1/12 17h03 e de 2/12 06h06) | forcaDaFicha, reforcoCfg, reforcoSalvar, reforcoPct, reforcoMil, timeDoPvp, reforcoSai, ivsTxt, golpeDaEspecie, ladoFisico, lutaDe, medirLuta, lutaEstimada, reforcoRivais, tipoBate, forcaContra, notaDoTime, reforcoMede, precoShiny, precoShinyTxt, reforcoValor, reforcoServe, reforcoGuardar, reforcoValorTime, reforcoDecide, reforcoFichaTxt, reforcoComprar, reforcoAgir, reforcoConferir, reforcoOlhar, reforcoChegou |
| 2239 a 2319 | varredura do Mercado para uma ordem: olha os anúncios que já estão lá, do mais caro para o mais barato, e manda UMA mensagem com as melhores opções | reforcoVarrer, mercadoLer, mercadoLinha, mercadoGravar, scoutPedir, scoutPagina, scoutOlhar, scoutEncerrar |
| 2320 a 2575 | comandos das ordens | reforcoTexto, comandoOrdem, precoDoMesmo, conferirCompra, despejo, papelIv, decidirComIa |
| 2576 a 2945 | arquivo para o Claude (2.3.8): tudo num .txt na pasta Downloads, no lugar das mensagens grandes no Telegram | recebeuCompletas, pedirCompletas, quando, limpar, baixarArquivo, mandarArquivoTelegram, ghChave, b64DeBytes, ghB64, ghUrl, ghShaDe, lerExtrasGitHub, lerEstadoExtras, guardarComprasExtras, lerSinaisDaExtra, textoDoHtml, lerPaginaTracker, lerTracker, resumoTracker, ghFalhando, ghSubir, ghMenuChave, ghPartes, ghRelatorio, ghHoraDoHistorico, pedacoTela, baixarArquivoCom |
| 2946 a 3232 | 2.4: a conta inteira pela ponte 1.4, preço com 30 dias da Tabela do jogo, subida automática, Mochila e análise de 12 h | pedirTipos, recebeuTipos, montarCatalogo, lerConta, fichaDaConta, timeTexto, proximaBusca, buscarHistorico, ehDaBusca, regDe, responderPreco, coberturaDias, listaEspecie, especiesParaCarga, rodarCargaEspecie, textoCargaEspecie, mediaIngenua, precoPorCodigo, fmtCoins, mochilaTexto, nomeRota, salvarSubida, etapaPara, executar, irPara, pararSubida, conferirSubida |
| 3233 a 3363 | 2.4.4: olho nas capturas | salvarCap, minhaCaptura, acharFichas, pedirFichas, recebeuFichas, nomeCaptura, textoCaptura, paraAvaliar, avaliacaoDe, avaliarCapturasExtra, novaCandidata, olharCapturas, proximaCaptura, avaliarCaptura, conferirEsperaTime |
| 3364 a 3456 | Casa: fila do XP Share (3/12/2026; pedido dela às 06h43, decisões das 06h50 e 06h56) | casaFila, casaSubiu, casaNivelDe, casaPosto, casaEntrar, casaTitular, casaDecide, casaTick, casaPerguntar, casaTexto, comandoCasa |
| 3457 a 3485 | 2.5: destino de captura e compra: PvP (troca sozinho) ou anúncio (com a IA conferindo, sem ok) | nivelPvp, nivelArena, forcaAntiga, forcaEm, forcaPvp |
| 3486 a 3514 | 2.8.1: harmonia do time de PvP | multTipo, harmonia |
| 3515 a 3984 | 2.11.10: papel no PvP (pedido dela em 17/11) | papelPvp, tiposPvp, tipoPt, statsArena, NOME_TIPO_PT, harmoniaTexto, relatarMsg, lucroTxt, resultadoTxt, naFila, planoVenda, proximoPlano, planoVendaJa, publicarAnuncio, anunciarProposto, negarDepois, destino, carregarEspecies, npSoma, npScore, npNotaEspecie, npNotaLinha, npBase, notaDeNascimento, potencialNota, alcanceDe, autoPlace, anotarSinc, sincronizarTimes, timeTravado, travarTime, comandoPvpTroca, trocarPvp, compradoParaPvp, shinyDeRevenda, ehShinyDeRevenda, vendaDeRevenda, trocarPvpCom, filaAnuncio, entrarNaFila, sairDaFila, anunciarDaFila, autoAnunciar, depoisDaCompra, precoFragmento, comandoFragmento, exemploItem, compraItem |
| 3985 a 4127 | 2.7.6: medição das compras: o que o bot previu x o que vendeu de verdade | especieNv, viaDe, medirCompras, sinalG, tempoTxt, situacaoVia, viaLigada, avisarPausa, textoResultados, resumoParaIA |
| 4128 a 4195 | 2.6: revisão a cada 6 h: time de PvP e o que devia estar anunciado | revisar |
| 4196 a 4234 | 2.5: captura pelo evento do jogo ("capturado"; paraDepot falso = foi para a Coleção) | capturaEvento, olharPendentes |
| 4235 a 4271 | 2.5: sorteios (quantos participam) | familiaNoSorteio, sorteioEvento |
| 4272 a 4384 | 2.7: mensagem de comprador no chat de Trade (só avisa; responder fica com ela) | valoresDe, anotarNegociacao, negociacaoVendida, comercioEvento, textoDm, amigoEvento |
| 4385 a 4452 | 2.7: Depot vendido ao NPC (a cada 1 h e pelo botão da "coleção") | depotEvento, fichaCapturaDepot, ehLixo, lotacaoAviso, venderDepot, limparColecao |
| 4453 a 4518 | 2.7: balanço das 23h | diaLocal, balancoDoDia |
| 4519 a 4633 | 2.7.1: ovos (Mystery Egg P2, P3, P4 e Shiny Egg) chocam sozinhos | ehOvo, chaveDeOvo, potDoValor, objetoDe, gravarPedidoOvo, modeloPorOvo, modeloAbrir, estoqueDeOvos, ovoDepoisDaFalha, comandoOvos, cuidarOvos |
| 4634 a 4942 | 2.7.2: ovo chocado, compra que não foi do bot, prêmios do PvP e marcos do dia | marco, nomeOvo, chaveOvo, potDoOvo, ovoColocado, chocadeiraMudou, ovoDe, nasceu, ovoEventoDireto, verNovosNaConta, objetosK, compradoEvento, compraChegou, destinoComBotao, ovosNaBolsa, pvpTier, pedirPvpMensal, pvpTabelaEvento, previsaoPvp, linhaPvpMensal, pvpMensalRelatorio, exportarPedido, pvpVivo, pvpMensalEvento, comandoPvp |
| 4943 a 5134 | 2.5: itens com preço errado | saldoEmGemas, itemPreso, itemBarra, regraItem, estoqueCfg, tetoDoEstoque, mediaEmGemas, estoqueTem, estoqueEmLance, estoqueCompradoNoDia, estoquePorVia, estoqueSorteioPerdido, alvoDoEstoque, estoqueFalta, estoqueNoResumo, estoqueNaLista, textoEstoques, recebeuResumoItens, normItem, refItem, recebeuItemMercado, taxaCoinsItens, textoTaxaCoins, refsItensTexto |
| 5135 a 5240 | 2.5: textos do jogo (Wiki, Novidades, telas): uma vez por dia | hashTxt, trechosDe, lerTextosJogo, comandoSubir, iniciarSubida, analisar |
| 5241 a 5443 | 2.4.1: vender pelo bot (sempre com o seu "ok"), avisar vendas com lucro, trocar hunt e pokemon pelo bot | perguntaAberta, proporGuardar, propostaGuardada, propor, responderProposta, pedirOk, salvarPlanos, podeAnunciar, meusLidos, semListaTxt, meusAgora, acharAnuncio, nomeAnuncio, criarAnuncio, textoReanuncio, nomeDoAnuncio, recebeuCriado, conferirCancelado, formatoEditar, avisoPreco, mudarPreco, comandoAnunciar, comandoCancelar, comandoMudar |
| 5444 a 5957 | 2.4.3: o preço dos seus anúncios desce sozinho | ehLendario, precoParaLiquido, zeroIA, inicioAnuncio, custoEmGemas, folgaComeco, prazoVenda, montarPlano, fracComeco, precoAlvo, comecoDe, concorrentes, custoEnxuto, custoCurto, origemDe, horasTxt, escadaPlano, descidaNoPiso, motivoNoPiso, soltarTravaTm, proximoPreco, avaliarAnuncio, mudarAuto, estendeAoVencer, descidaShinyCfg, custoShinyDoBot, descidaShiny, descidaShinyTexto, avisoZeroShiny, comandoDescidaShiny, ajustarPrecos, comandoFixar, pedirVendas, itemDaLinha, listaFamilia, nicksFamilia, ehFamilia, nomeFamilia, anotarFamilia, marcarCompraFamilia, textoFamilia, recebeuMinhasCompras, livroVenda, recebeuMinhasVendas, itensGastos, idDoItem, custoFifoItem, consertarVendasItem2136, acharHunt, acharLutador, trocarCaca, trocarLutadorEHunt, comandoHunt, comandoAtivo |
| 5958 a 5973 | lances | acertarRelogio, agoraServidor, gastoPvp |
| 5974 a 6130 | 2.11.0: filtros de revenda e ponte com as contas extras | giroSemana, motivoGiro, filtroRevenda, classeExtras, tgApi, quadroEscrever, quadroGitHub, quadroPublicar, sinalSoExtras, sinalExtras |
| 6131 a 6699 | 2.11.41 (pedido dela em 20/11: "pode fazer com que todos os comandos da principal também valham para as secundárias") | extrasDados, salvarPlanosExtras, apelidoExtra, nickExtra, logComandoExtra, publicarComando, fichaExtra, pokemonsDaExtra, acharNaExtra, anuncioDaExtra, extraDoPokemon, compraDaExtra, custoExtra, rotaExtra, comandoExtra, textoColecaoExtra, novoPlanoExtra, naoVendeuA, anunciarNaExtra, pidDaExtra, mudarNaExtra, cancelarNaExtra, precoNaExtra, fixarNaExtra, lerDadosDaExtra, mandarCustosExtra, refItemMoeda, arredCoins, shinyDaExtra, anunciosLidos, vagasDaExtra, esperaCriarMs, planoVivo, planoVenceu, comprasParadas, quemSobeNaVaga, cuidarAnunciosExtras, v3OlharPedidoRelatorio, extrasTirados, marcarTiradoDaExtra, v3AnunciarComprasExtras, avaliarPlanoExtra, textoExtrasRelatorio, testarExtras, vigiaLinks, vigiaSinal, vigiaTexto, versaoRodando, versaoMaior, versaoConferir, versaoTexto, versaoEntrou, socorroDaAba |
| 6700 a 6892 | Verificação de humano do jogo (v1.555.4, 16/12/2026): avisa na hora, nunca clica | humanoNaTela, humanoPasso, humanoTexto, humanoVigia, durMin, extrasSemSinal, vigiaExtras, cautelaDe, cautelaTexto, comandoCautela, cautelaBarra, agendarLance, verificarLances, gastoGemas24h, emJogoGemas, lancePago, registrarPago, acharLance |
| 6893 a 6939 | 2.12.4 (V3): reserva do PvP | v3GanhoTroca, v3Reservar, v3NaReserva, v3TaxaVitoria, v3Trabalho, v3TextoReservas, v3RevisarReservas |
| 6940 a 6987 | 2.12.0 (V3, peça 1): Mercado próprio, varredura de reforço do PvP e comando "mercado" | v3Cfg, v3Set, v3Filtro, v3FeedTick, v3Patrimonio, v3Lista |
| 6988 a 6992 | 2.12.11 (V3): rotina da madrugada | v3NoiteLog, v3Hash |
| 6993 a 7099 | 2.12.75 (25/11, pedido dela: "pode fazer os comandos que você quiser para checar a qualidade da IA", até US$ 40) | testeIADados, testeIASubir, testeIAProximo, testeIADossie, testeIAComecar |
| 7100 a 7554 | 2.12.81 (25/11): trilha de shiny caro, em SIMULAÇÃO | simFaixaTeto, shinyForte, simDegrau, giroTeste, giroCfg, shinyGiro, shinyLentoAberto, giroNum, giroTexto, comandoGiro, simChance, simPct, simRedondo, simNuvem, simMaiorExtra, simAuto24, baixarApoioShiny, preverShiny, dossieAoVivo, simLista, shinyPrecos, shinyPrecoAnotar, shinyPrecosTexto, simShinyOlhar, simProximo, simTexto, comandoSimulacao, censoComecar, censoPagina, censoEvento, censoFim, avisoSaqueMaior, v3NoiteComecar, v3NoiteFase, v3NoiteWiki, v3NoitePagina, v3NoitePerfil, v3NoiteEvento |
| 7555 a 7698 | 10/12 08h58, pedido dela: o site dos guias (pokeidleguide.io) lido sozinho, de madrugada | guiasPegar, guiasPegarBytes, guiaMarca, guiaImagens, guiaImagemNome, guiasMudancas, guiaArquivo, guiasMensagem, guiasLer, espelhoLigacoes, marcaInteira, espelhoLer, guiasHoraDeLer |
| 7699 a 7755 | 2.12.17 (V3): dados do painel da central das lives | v3Painel, v3PainelContarMeus, v3PainelSubir |
| 7756 a 7980 | 2.12.23 (V3): conselheiro do dia | v3Linha, v3ShinyMed, v3PreyMelhor, v3IdsHunt, v3PreyExtra, v3Kph, v3ViradaMs, v3ConselhoTexto, v3ComandoLote, v3Lote, v3ComandoMercado, v3Descer, v3Comando, analisarMercado |
| 7981 a 8016 | 2.11.53: Torneios da Comunidade (streamers abrem torneios; em 20/11 o Dersin abriu dois) | idDoDetalhe, guardarTorneio, textoTorneios |
| 8017 a 8132 | gravação de pedidos ao jogo (para o Claude aprender formatos novos) | mascarar, anuncioCitado, formaDe, rotina, saida, entrada |
| 8133 a 8288 | 2.14.0 (26/11, pedido dela: "você não consegue fazer os testes só? em grande quantidade"): laboratório de Treinamento | labBaixar, labProxima, labTick, labResultado, labTexto, leilaoPedir, leilaoGuardar, recebeuLeilao, recebeuLeilaoLote, leilaoTick, leilaoNome, leilaoAberto, comandoLeilao, leilaoRelatorio, receber, receberSaida, provavelCompra |
| 8289 a 8524 | 2.11.28: Passe, boosts e Outland (pedido dela em 18/11) | diaBR, inicioDiaBR, ativo, chaveBoost, horaMin, lerEstadoPasse, lerPasseTexto, diagAuto, lerWelcomeInteiro, passeResgatado, boostPedeAcao, twitchShiny, proximoDoPasse, diaDeCaptura, autoCompleto, cuidarDoPasse, trocarBolas, v3BolaLigar, v3BolaVigia, fimDoBoostDaBeast, cuidarDaBeast, pedirLivesObj, lembreteVespera |
| 8525 a 8609 | Lembretes da Loja: Pacote de Suprimentos e Passe Premium | suprimentosAte, diaEHora, avisoSuprimentos, avisoPremium, lembrarDaLoja, lembrarBeast, ehOutland, melhorTierOutland, cuidarDaOutland |
| 8610 a 8655 | reposição automática no NPC | compraNaLoja, repor |
| 8656 a 8827 | situação da conta: contadores de farm e relatório (menu "Mandar relatório da conta") | novoFarm, anotarPkMud, porCimaDoRetrato, lerEstadoConta, anotarCaptura, contarBatalha, lerCampo, lerPvp, recebeuMeus, relatorioConta, pedirRelatorio, relatorioTexto, avisoEstoque |
| 8828 a 8998 | 2.11.44: Prey (atualização de 20/11) | chaveDiaPrey, preyCartela, preyBonusDe, preyBonusTexto, preyResumo, preyLog, preyLer, preyContagem, preyGasto, preyPasso, preyUmGolpe, preyAvancar, preyEscolher, preyDaConta, preyGanho, preyTrocaConta, cacaMedir, preyTrocaSimular, preyRegioesBoas, preyCuidar |
| 8999 a 9266 | Torre Eterna: subida diária sozinha na principal e registro por andar (19/12/2026) | torreChefes, torreTroca, torreCfg, torreCatalogo, torreInimigos, torreViu, torreSalvar, torrePodeLutar, torreEntra, torreOpcao, torreQuemLuta, torreTrocas, torreTexto, torreDiarioTexto, torreVoltaPasso, torreVoltar, torreComecar, torreNoCentro, torreCacador, torreEntrada, torreAndarAtual, torreFecharAndar, torreTrocarSePreciso, torreLer, torreCuidar, comandoTorre |
| 9267 a 9767 | 2.11.43: conselheiro de hunt (pedido dela em 20/11, com teste automático sem perguntar) | salvarCons, logCons, diaEvento, diaAgora, fimDoDiaCons, diaChaveData, escudoAgora, fatorEstagio, valorShiny, espDaHunt, valorHunt, efetivo, effHunt, medCons, chaveCons, conselheiroEv, medir, bolaRef, chanceDe, pctBr, vezesBr, nomeOp, trocarPara, noLugar, outraCoisaMexe, voltarBase, pararPorMao, avaliarTeste, candidatasCons, jaTestado, cicloConselheiro, cuidarConselheiro, textoConselheiro, comandoConselheiro, checarHuntsNovas, olharSaldo, checar, ligar |

## pokeidle-lives.user.js (versão 1.51, 2391 linhas, 15 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 33 | cabeçalho e começo do script | escondidaReal, visivelReal |
| 34 a 57 | CONFIGURAÇÃO |  |
| 58 a 466 | FUNÇÕES PURAS (testadas fora do navegador) | tiposDePremios, pacotesDoCanal, maxHoras, horasResgataveis, melhorPacote, pacotesDePremios, versaoMaior, urlCanal, urlCurta, recomendar, textoRecomendacao, precisaSequencia, escolherCanal, extrairCanais, lerListaColada, lerNumeroTela, avaliarContagem, ajustarAbas, posicaoJanela, planoResgate, horaCurta, milhar, textoPlano, lerComandoResgate, lerOrdemTexto, combinarPacotes, lerEstadoJogo, ordenarCanaisDoResgate, fimPelasDuasLeituras, leiturasTxt, entregasDoResgate, resumoEntregas, botaoQueAbreOChat |
| 467 a 483 | 1.50 (15/12/2026 11h44): Capture Boost da Twitch ligado direto. Pedido dela: "quero deixar o boost de capture da Twitch ligado 24 horas sem parar, que | capturaAutoQuer, saldoCaiu |
| 484 a 640 | NAVEGADOR | agora, gravarKick, ler, gravar, $, dorme, logar, hora, cookie, cfg, canais, naoSegue, idFixo, centralViva, atualizarCustos, souLider, abasDe |
| 641 a 786 | leitura das plataformas | gqlTwitch, lerTwitch, kickJson, lerKickVivo, lerKickSaldo, lerSegueTwitch, lerPremiosTwitch, listaDePremiosKick, lerPremiosKick, premiosDaTela, fimDoBonus, anotarFins, autoCapturaEstado, autoXpEstadoGlobal |
| 787 a 943 | ORDENS DE RESGATE (1.21) | textoOrdem, criarOrdem, textoOrdens, descreverPacotes, guardarOpcoes, lerSegueKick, guardarSaldo, logarVarredura, atualizarPlataforma |
| 944 a 1398 | ABA DE LIVE (Twitch ou Kick) | plataformaDaPagina, canalDaUrl, idDaAba, iniciarAba, fechar, navegar, clicarPortao, clicarBau, videoTocando, saldoDaTela, lerMeuSaldo, ciclo, aparecer, vis, txt, rotulo, temNumero, menuAberto, testarResgate |
| 1399 a 1552 | PÁGINA DO JOGO | iniciarJogo, capturar, cicloJogo, recebeuPonte, aplicarJogo, pedirJogo, lerDoVigia, responder |
| 1553 a 2113 | CENTRAL (aba sem vídeo, numa janela só das lives) | iniciarCentral, montarPainel, lerPainelGh, desenharDash, mostrar, ciclo, abrirAbas, reiniciarAba, custoNoCanal, abasAbertas, canaisQuePagam, executarResgate, vivoAgora, conferirResgates, conferirEntregas, reverBloqueios, resgatarAgora, autoXp, autoCaptura, mudarOrdem, executarOrdens, conferirVersao, recarregarAbasAntigas |
| 2114 a 2245 | RELATÓRIO | montarRelatorio, relatorio |
| 2246 a 2297 | LIGAR, DESLIGAR, PLANO | ligar, mudarAbas, desligar, textoPlanoAgora |
| 2298 a 2354 | GITHUB (1.16) | ghChave, ghB64, ghUrl, ghSha, ghSubir, ghRelatorio, ghMenuChave |
| 2355 a 2374 | MENU DO TAMPERMONKEY |  |
| 2375 a 2391 | QUEM SOU EU |  |

## pokeidle-extra.user.js (versão 1.94, 1586 linhas, 20 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 18 | cabeçalho e começo do script |  |
| 19 a 72 | REGRAS (tudo que dá para ajustar está aqui) |  |
| 73 a 90 | memória (fica no navegador deste perfil) | salvar, agora, hora, fmt, registrar |
| 91 a 165 | estado da conta, montado com o que o servidor manda | doDia, outlandTierBom, outlandSeletor, outlandAlvo, somLigar, somEstado, somaItens, huntDe, nomeHunt, taxaXp, conta |
| 166 a 416 | 1.5: avisos de captura | avisar, fichaTxt, textoCaptura, capturaAvaliada, vencidosParados, capturasSemResposta, lotacaoAviso, capturasVendaveis, conferirColecao, fundirEstado, mudouLugar, meusAnuncios, receber, receber2, aprender, mandar, religarBola |
| 417 a 468 | 1) repor poção e revive | contaArremessa, repor |
| 469 a 543 | 2) parada no Centro: cura e volta | religar, diaNovo, fugirDoDia, quedaXp |
| 544 a 661 | 3) escada de hunts | degraus, brecha, trocarPara, passoTroca, passoTroca2, escada |
| 662 a 666 | 4) 1.6: sorteios do Mercado a pedido da principal |  |
| 667 a 899 | 1.84 (14/12/2026): farm e Pokedex no relatório das extras, como na principal. Pedido dela: "era para as secundárias terem sempre o mesmo tipo de infor | farmNovo, farmEvento, farmTxt, dexTxt, ehPrincipal, inteiro, reservaSorteio, estoqueParado, receberSinal, passoSorteio, anotarResposta, eventoMercado, sortTxt, quandoComprou, textoReanuncio, textoCompraAnunciada, paradoNaConta, outroEsperaVaga, anunciarNaHora, pendDe, comprasSemAnuncio, shinyDoSinal, precoShinyComprado, botaoAnunciarShiny, textoGanhou, amostrar |
| 900 a 1172 | 5) 1.20: comandos da principal (os mesmos do Telegram da principal, com o nome desta conta na frente) | pidDe, semAcentoX, taxaPk, liquidoPk, nomeCompra, descAn, moedaTxt, guardarMeus, pedirMeus, sumiu, vendidoNaHora, conferirSumidos, vendasDaConta, respostaJogo, textoJogo, subirRelatorio, statusTexto, executarComando, cmdHunt, equipeVaga, equipeSai, cmdEquipe, cmdAnunciar, cmdMudar, cmdCancelar, subirEstado, dadosParaPrincipal |
| 1173 a 1173 | 1.15: vigia da própria conta |  |
| 1174 a 1231 | Verificação de humano do jogo (v1.555.4, 16/12/2026): avisa na hora, nunca clica | humanoNaTela, humanoPasso, humanoTexto, humanoVigia, vigiar |
| 1232 a 1258 | relógio | cuidarDoPasse, tique |
| 1259 a 1286 | 1.23: custo ou captura nas mensagens de anúncio (pedido dela em 20/11) | minhaCapturaExtra, ligarCustos, origemExtra |
| 1287 a 1347 | 1.22: Depot ao NPC e mensagens de negociação | lixoExtra, venderDepotExtra, nomeDoAnuncioCom, avisarComercio, comercioEvento |
| 1348 a 1448 | 1.21: Prey (atualização de 20/11) | diaPrey, preyC0, preyBonusTxt, preyDoEstado, preyEvento, preyContagem, preyGasto, preyPasso, preyUmGolpe, preyAvancar, preyEscolher, preyRegioesBoas, preyCuidar |
| 1449 a 1468 | etiqueta na tela (clique abre o registro) | situacao, dh, ativoTxt |
| 1469 a 1566 | 1.83 (14/12/2026): trilha de abates do inicial no relatório. Pedido dela: "Quero também o Ao2 das extras no relatório" (ela conferia à mão na ficha do | inicialTxt, nomeRelatorio, relatorio, baixarRelatorio, pintar |
| 1567 a 1586 | ligação com a conexão do jogo (mesma técnica da ponte) | escutar |

## pokeidle-extra-ponte.user.js (versão 1.20, 356 linhas, 1 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 356 | cabeçalho e começo do script | guardado, horaCurta, mandar, reenviarPendentes, mandarArquivo, ghChave, ghB64, ghUrl, ghShaDe, estadoSubir, ghSubir, ghMenuChave, relatorioChegou, paraPagina, situacao, lerQuadroTexto, entregar, minutos, leituraBoa, principalMuda, painelDaPrincipal, semLeitura, lerArquivo, lerFixada, lerQuadro, versaoMaior, versaoConferir, socorroDaAba |

## pokeidle-vigia.user.js (versão 0.21.0, 1335 linhas, 27 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 25 | cabeçalho e começo do script |  |
| 26 a 38 | O QUE ESTE SCRIPT É (28/12/2026) |  |
| 39 a 48 | REGRAS DOS AVISOS (tudo o que dá para ajustar está aqui) |  |
| 49 a 258 | FUNÇÕES PURAS (testadas fora do navegador) | fmt, virg, moedaTxt, ivTxt, fichaTxt, capturaMerece, amostrar, textoCaptura, textoCompra, textoVenda, anotarAchado, anotarSorteio, textoRadar, guardarEstado, pokemonVale, retratoTxt, semSegredo, olharSaida, fundirEstado, interpretar |
| 259 a 306 | SELETOR DA OUTLAND (0.21.0, 31/12/2026) | guardarOutland, seletorOutland, problemas, situacaoTxt |
| 307 a 314 | SINAL DE VIDA (0.2.0, 28/12/2026) | linkSinalOk, sinalQuer |
| 315 a 332 | COMANDO "exportar" PELO TELEGRAM (0.5.0, 28/12/2026) | comandosNovos |
| 333 a 344 | UMA RESPOSTA SÓ PARA O "exportar" (0.6.0, 28/12/2026) | resumoExportar |
| 345 a 365 | LEITURA DO MERCADO E DO RANKING (0.7.0, 28/12/2026) | pedidoDeLeitura |
| 366 a 376 | ANÚNCIOS NOVOS NA HORA (0.9.6, 29/12/2026) |  |
| 377 a 432 | SHINY ABAIXO DO PREÇO, PELO MODELO DE SHINY DO BOT ANTIGO (0.9.5, 29/12/2026) | contarShinyVendido, giroCoef, shinyGiro, arvoreDoModelo, preverShiny |
| 433 a 470 | VALOR DE UM SHINY: UMA FUNÇÃO SÓ (0.15.0, 31/12/2026) | papelDaFicha, fatorIvShiny, valorShiny, ataqueTxt, valorShinyCurto, valorShinyTxt, textoShinyBarato |
| 471 a 519 | AVISO DE SHINY COM A IA, COMO NO BOT ANTIGO (0.17.0, 31/12/2026) | shinyCandidato, dossieShiny, shinyDecide, anotarShiny, iaCicloChave, iaGasto, iaCusto |
| 520 a 530 | VERIFICAÇÃO DE HUMANO DO JOGO: AVISA, NUNCA CLICA (0.17.0, 31/12/2026) | humanoPasso |
| 531 a 554 | BÔNUS DE LIVE DO JOGO PARA O SCRIPT DAS LIVES (0.20.0, 31/12/2026) | bonusParaLives, humanoTexto, apoioTxt, usarApoio |
| 555 a 614 | REFORÇO DE PvP: SHINY QUE PODE CARREGAR O TIME (0.12.0, 30/12/2026) | nivelArena, candidatoReforco, textoReforcoPvp, listaReforco, reforcoNovos, fichaCurta, agendaLeitura |
| 615 a 646 | DIÁRIO: TENDÊNCIA DIA A DIA (0.9.0, 29/12/2026) | diaDe, diaDoDiario, anotarTetos, anotarEconomia, diarioTxt |
| 647 a 769 | ARQUIVO DE TODAS AS VENDAS, PARA O TREINO DO MODELO DE PREÇO (0.9.1, 29/12/2026) | nomeLimpo, nomesParecidos, linhaDeVenda, arquivarVenda, guardarVendaGlobal, podarVendas, quantil, grupoPot, faixaNivel, parecidas, taxaVenda, textoOportunidade, radarCobre, precoSugerido, precoNoRelatorio, textoPreco, nomesDeItens, nomeItem |
| 770 a 798 | PREÇO DE ITEM PELOS ANÚNCIOS JÁ LIBERADOS (0.11.0, 29/12/2026) | anotarFaixa, conselhoItem |
| 799 a 999 | QUADRO DAS CONTAS PARA O PAINEL DAS LIVES (0.11.0, 29/12/2026) | painelTxt, buscaTxt, vendasDaBusca, tetosRadar, mudancasDoEstado, lerMercado, lerPvpMensal, relatorioTxt, estadoNovo, diagNovo, diagnosticoTxt |
| 1000 a 1008 | NAVEGADOR | agora, ler, gravar |
| 1009 a 1042 | TELEGRAM (uma função de envio; fila com intervalo para não estourar o limite) | enviar, proximo, avisarUmaVez |
| 1043 a 1094 | ESCUTA DA CONEXÃO DO JOGO (só acrescenta um ouvinte; o envio do jogo não é tocado) | receber, iaLigada, perguntarIA, humanoNaTela |
| 1095 a 1144 | PEDIDOS DE LEITURA AO JOGO (0.7.0) | pedir |
| 1145 a 1151 | RELÓGIO: problemas e sinal de vida |  |
| 1152 a 1288 | GITHUB (0.3.0, 28/12/2026) | ghChave, ghB64, ghUrl, ghSubir, ghLer, ghUltimaGravacao, ghDiagnostico |
| 1289 a 1335 | MENU DO TAMPERMONKEY |  |
