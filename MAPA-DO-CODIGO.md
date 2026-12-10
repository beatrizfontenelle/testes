# Mapa do código (gerado por `node testes-automaticos/mapa.js`; não editar à mão)

Para que serve: achar em segundos onde mora cada mecânica antes de mexer. Primeiro a tabela das decisões (uma decisão, uma função), depois cada script seção por seção, com as linhas e as funções declaradas.
As seções do monitor ainda estão na ordem em que foram escritas (por versão), não por mecânica. A reorganização por mecânica é feita aos poucos, uma mecânica por commit, e este mapa acompanha sozinho.

## Onde mora cada decisão

| Script | Decisão | Função (linha) |
|---|---|---|
| monitor | Compra em Gemas: função central de lance, com a trava única de gasto | `agendarLance` (6495) |
| monitor | Compra de reforço do PvP | `reforcoComprar` (2045) |
| monitor | Compra feita por uma conta extra | `compraDaExtra` (5925) |
| monitor | Trava da revenda | `travaRevenda` (1792) |
| monitor | Preço de um anúncio (preço único) | `precoUnico` (1235) |
| monitor | Mudança de preço de anúncio (escada) | `ajustarPrecos` (5417), `mudarAuto` (5377), `mudarPreco` (5140) |
| monitor | Descida do shiny comprado para revenda | `descidaShiny` (5400) |
| monitor | Anúncio automático das compras das extras e quem sobe na vaga | `v3AnunciarComprasExtras` (6321), `quemSobeNaVaga` (6175) |
| monitor | Troca de caça e de pokemon ativo | `comandoHunt` (5697), `acharHunt` (5656), `trocarCaca` (5676), `trocarLutadorEHunt` (5688) |
| monitor | Valor de uma hunt para o conselheiro | `valorHunt` (8588), `effHunt` (8605) |
| monitor | Mensagem no Telegram (toda mensagem sai por aqui) | `enviar` (442) |
| monitor | Pergunta com botões de sim e não | `propor` (5052) |
| monitor | Comandos que ela manda pelo Telegram | `tgComando` (1486) |
| monitor | Relatório para o GitHub | `ghRelatorio` (2633), `baixarArquivoCom` (2663), `ghSubir` (2600) |
| monitor | Painel das 4 contas | `v3Painel` (7349) |
| monitor | Rotina da madrugada (saúde do jogo, wiki, faixas do PvP) | `v3NoiteComecar` (7127), `v3NoiteFase` (7136), `v3NoiteWiki` (7168) |
| monitor | Censo dos shiny do servidor | `censoComecar` (7089) |
| monitor | Guias do pokeidleguide.io lidos todo dia e espelho do /hunt do site | `guiasLer` (7272), `guiasMudancas` (7254), `guiasMensagem` (7267), `espelhoLer` (7328) |
| lives | Resgate automático de XP (Twitch e Kick) | `autoXp` (1910) |

## pokeidle-monitor.user.js (versão 2.109.0, 9026 linhas, 56 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 54 | cabeçalho e começo do script | bombaTempo, setInterval, setTimeout, clearTimeout |
| 55 a 334 | CONFIGURAÇÃO | TELEGRAM_TOKEN, estoqueTetoPct, patGeral, geralMaxCompra, testeMaxCompra, resolverSistema, geralFeat, ajustarGeral, modeloGeral, preverGeral, semExtra, candidatoGeral, distShiny, sujasShiny, realShiny, pedirShinys, varrerShinys, contarShinys, recebeuShinyLista, pvpTimesLog, pvpParesLog, pvpPartidaEvento, pvpPartidaInteira, pvpHistoricoEvento, $, num, visivel, fmt |
| 335 a 365 | leitura da tela | lerChip, ler |
| 366 a 394 | bônus com hora para acabar | lerBoosts |
| 395 a 414 | esconde os avisos "CAPTURA REALIZADA" do Sniper (ele confunde as capturas da hunt com compras) | ehAvisoCaptura, esconderAvisos, observarAvisos |
| 415 a 548 | envio | importante, salvarPendentes, horaCurta, anotarFalha, falhasTexto, enviar, proximo, avisoLocal, comChatId, somMudoLigar, somMudoEstado, marcarClique, foiVoce, avisar |
| 549 a 580 | estado guardado (não repete aviso depois de recarregar) | agoraMs, rotuloFn, marcarTempo, tempoTexto, est, salvar, horasRestantes |
| 581 a 604 | Mercado (anúncios que o jogo já recebe; o script ponte repassa) | hora, precoTxt, descr, linha, dec, usd, emGemas, faixaNivel, semInfladas, quantil |
| 605 a 919 | vendas ao vivo (Histórico global do Mercado, com a ficha completa de cada pokemon vendido) | indexar, ehMarcado, nomeLimpo, nomesParecidos, mesmaFicha, marcarSalto, nomeItemDe, guardarVendaItem, medianaDe, precosItensAbrir, refItemDias, precoItemDia, guardarPrecosItens, medianasDoItem, sacrificioTeto, sacrificioOlhar, sacrificioChegou, sacrificioTexto, precosItensTexto, guardarVendasItens, guardarVenda, guardarVendaCoins, guardarVendasCoins, real, guardarVendas, pedirAoJogo, pedirHistorico, pedirLonga, textoCargaLonga, recebeuHistorico, grupoP, maisParecidas, resumoEspecie, proximaVitrine, pedirAnuncios, recebeuVitrine |
| 920 a 984 | IA (Claude pela API, com os créditos do plano Max) | mesAtual, gastoMes, iaLigada, avisoIa, sistemaIA, perguntarIA, perguntarIA1 |
| 985 a 1133 | comandos pelo Telegram (2.3.6) | semAcento, numBr, lerFicha, lerPedidoTexto, acharEspecie, taxaPokemon, liquido, liquidoItem, gemasTxt, lucroCurto, lucroOuPrejuizo, fichaTxt, dec3, pertoNivel, eleMesmo, corteAlto, semAltas, parecidasDe, compsItens, compsFaixa, xDe, ajustarModelo, modeloEspecie, confDe, basePreco |
| 1134 a 1733 | 2.11.37: modelo novo de preço (aprovado por ela em 19/11) | usarModeloNovo, arvoreNovo, v3DriftFaixa, v3DriftCalc, preverNovo, preverNovoCru, fatorIvAtaque, basePrecoModelo, basePrecoModelo0, precoUnico, precoUnicoTxt, baixarModeloNovo, textoModeloNovo, responderPrecoCom, lerTopo, topoProximo, topoEvento, comprarAnuncio, pedirCompraAnuncio, ordemAberta, esperarChegada, ordemPaga, ordemDoPokemon, origemDaCompra, pedirLives, juntarAtivoEHunt, tgComando, naoEntendi, comandoColecao, interpretar, comandoAtrasado, tgPulso, tgSouEu, tgLer |
| 1734 a 1745 | relatório (o que aconteceu com cada candidato; não gera mensagem) | registrar, pctTxt |
| 1746 a 1876 | triagem: o óbvio vai direto para o lance; a dúvida vai para a IA | temSaldo, ehDeExtra, estoqueRevenda, folgaEstoque, lucroMinCoins, lucroMinimo, pessimistaMinimo, classeCompra, classeFinal, vagas, freioModo, freioLigado, travaRevenda, classificar, fimMesPvp, valorDeSaida, vigiaManual, vigiaComprou, nomeVig, olharVigiaManual, comandoVigiar |
| 1877 a 2114 | Ordens de reforço do PvP (2.52.0, 2/12/2026; pedido dela de 1/12 17h03 e de 2/12 06h06) | forcaDaFicha, reforcoCfg, reforcoSalvar, reforcoPct, reforcoMil, timeDoPvp, reforcoSai, ivsTxt, golpeDaEspecie, ladoFisico, lutaDe, medirLuta, lutaEstimada, reforcoRivais, tipoBate, forcaContra, notaDoTime, reforcoMede, precoShiny, precoShinyTxt, reforcoValor, reforcoServe, reforcoGuardar, reforcoValorTime, reforcoDecide, reforcoFichaTxt, reforcoComprar, reforcoAgir, reforcoConferir, reforcoOlhar, reforcoChegou |
| 2115 a 2195 | varredura do Mercado para uma ordem: olha os anúncios que já estão lá, do mais caro para o mais barato, e manda UMA mensagem com as melhores opções | reforcoVarrer, mercadoLer, mercadoLinha, mercadoGravar, scoutPedir, scoutPagina, scoutOlhar, scoutEncerrar |
| 2196 a 2449 | comandos das ordens | reforcoTexto, comandoOrdem, precoDoMesmo, conferirCompra, despejo, papelIv, decidirComIa |
| 2450 a 2813 | arquivo para o Claude (2.3.8): tudo num .txt na pasta Downloads, no lugar das mensagens grandes no Telegram | recebeuCompletas, pedirCompletas, quando, limpar, baixarArquivo, mandarArquivoTelegram, ghChave, ghB64, ghUrl, ghShaDe, lerExtrasGitHub, lerEstadoExtras, guardarComprasExtras, lerSinaisDaExtra, textoDoHtml, lerPaginaTracker, lerTracker, resumoTracker, ghSubir, ghMenuChave, ghPartes, ghRelatorio, ghHoraDoHistorico, pedacoTela, baixarArquivoCom |
| 2814 a 3100 | 2.4: a conta inteira pela ponte 1.4, preço com 30 dias da Tabela do jogo, subida automática, Mochila e análise de 12 h | pedirTipos, recebeuTipos, montarCatalogo, lerConta, fichaDaConta, timeTexto, proximaBusca, buscarHistorico, ehDaBusca, regDe, responderPreco, coberturaDias, listaEspecie, especiesParaCarga, rodarCargaEspecie, textoCargaEspecie, mediaIngenua, precoPorCodigo, fmtCoins, mochilaTexto, nomeRota, salvarSubida, etapaPara, executar, irPara, pararSubida, conferirSubida |
| 3101 a 3231 | 2.4.4: olho nas capturas | salvarCap, minhaCaptura, acharFichas, pedirFichas, recebeuFichas, nomeCaptura, textoCaptura, paraAvaliar, avaliacaoDe, avaliarCapturasExtra, novaCandidata, olharCapturas, proximaCaptura, avaliarCaptura, conferirEsperaTime |
| 3232 a 3324 | Casa: fila do XP Share (3/12/2026; pedido dela às 06h43, decisões das 06h50 e 06h56) | casaFila, casaSubiu, casaNivelDe, casaPosto, casaEntrar, casaTitular, casaDecide, casaTick, casaPerguntar, casaTexto, comandoCasa |
| 3325 a 3353 | 2.5: destino de captura e compra: PvP (troca sozinho) ou anúncio (com a IA conferindo, sem ok) | nivelPvp, nivelArena, forcaAntiga, forcaEm, forcaPvp |
| 3354 a 3382 | 2.8.1: harmonia do time de PvP | multTipo, harmonia |
| 3383 a 3840 | 2.11.10: papel no PvP (pedido dela em 17/11) | papelPvp, tiposPvp, tipoPt, statsArena, NOME_TIPO_PT, harmoniaTexto, relatarMsg, lucroTxt, resultadoTxt, naFila, planoVenda, proximoPlano, planoVendaJa, publicarAnuncio, anunciarProposto, negarDepois, destino, carregarEspecies, npSoma, npScore, npNotaEspecie, npNotaLinha, npBase, notaDeNascimento, potencialNota, alcanceDe, autoPlace, anotarSinc, sincronizarTimes, timeTravado, travarTime, trocarPvp, compradoParaPvp, shinyDeRevenda, ehShinyDeRevenda, vendaDeRevenda, trocarPvpCom, filaAnuncio, entrarNaFila, sairDaFila, anunciarDaFila, autoAnunciar, depoisDaCompra, precoFragmento, comandoFragmento, exemploItem, compraItem |
| 3841 a 3983 | 2.7.6: medição das compras: o que o bot previu x o que vendeu de verdade | especieNv, viaDe, medirCompras, sinalG, tempoTxt, situacaoVia, viaLigada, avisarPausa, textoResultados, resumoParaIA |
| 3984 a 4051 | 2.6: revisão a cada 6 h: time de PvP e o que devia estar anunciado | revisar |
| 4052 a 4090 | 2.5: captura pelo evento do jogo ("capturado"; paraDepot falso = foi para a Coleção) | capturaEvento, olharPendentes |
| 4091 a 4124 | 2.5: sorteios (quantos participam) | familiaNoSorteio, sorteioEvento |
| 4125 a 4237 | 2.7: mensagem de comprador no chat de Trade (só avisa; responder fica com ela) | valoresDe, anotarNegociacao, negociacaoVendida, comercioEvento, textoDm, amigoEvento |
| 4238 a 4294 | 2.7: Depot vendido ao NPC (a cada 1 h e pelo botão da "coleção") | depotEvento, fichaCapturaDepot, ehLixo, venderDepot, limparColecao |
| 4295 a 4360 | 2.7: balanço das 23h | diaLocal, balancoDoDia |
| 4361 a 4464 | 2.7.1: ovos (Mystery Egg P2, P3, P4 e Shiny Egg) chocam sozinhos | ehOvo, chaveDeOvo, potDoValor, objetoDe, gravarPedidoOvo, modeloPorOvo, modeloAbrir, estoqueDeOvos, cuidarOvos |
| 4465 a 4764 | 2.7.2: ovo chocado, compra que não foi do bot, prêmios do PvP e marcos do dia | marco, nomeOvo, chaveOvo, potDoOvo, ovoColocado, chocadeiraMudou, ovoDe, nasceu, ovoEventoDireto, verNovosNaConta, objetosK, compradoEvento, compraChegou, destinoComBotao, ovosNaBolsa, pvpTier, pedirPvpMensal, pvpTabelaEvento, previsaoPvp, linhaPvpMensal, pvpVivo, pvpMensalEvento, comandoPvp |
| 4765 a 4939 | 2.5: itens com preço errado | saldoEmGemas, itemPreso, regraItem, estoqueCfg, tetoDoEstoque, mediaEmGemas, estoqueTem, estoqueEmLance, estoqueCompradoNoDia, estoqueFalta, estoqueNoResumo, estoqueNaLista, textoEstoques, recebeuResumoItens, normItem, refItem, recebeuItemMercado, taxaCoinsItens, textoTaxaCoins, refsItensTexto |
| 4940 a 5045 | 2.5: textos do jogo (Wiki, Novidades, telas): uma vez por dia | hashTxt, trechosDe, lerTextosJogo, comandoSubir, iniciarSubida, analisar |
| 5046 a 5223 | 2.4.1: vender pelo bot (sempre com o seu "ok"), avisar vendas com lucro, trocar hunt e pokemon pelo bot | perguntaAberta, propor, responderProposta, pedirOk, salvarPlanos, podeAnunciar, meusLidos, semListaTxt, meusAgora, acharAnuncio, nomeAnuncio, criarAnuncio, nomeDoAnuncio, recebeuCriado, conferirCancelado, formatoEditar, avisoPreco, mudarPreco, comandoAnunciar, comandoCancelar, comandoMudar |
| 5224 a 5719 | 2.4.3: o preço dos seus anúncios desce sozinho | ehLendario, precoParaLiquido, zeroIA, inicioAnuncio, custoEmGemas, folgaComeco, prazoVenda, montarPlano, fracComeco, precoAlvo, comecoDe, concorrentes, custoEnxuto, custoCurto, origemDe, horasTxt, escadaPlano, proximoPreco, avaliarAnuncio, mudarAuto, estendeAoVencer, descidaShinyCfg, custoShinyDoBot, descidaShiny, descidaShinyTexto, avisoZeroShiny, comandoDescidaShiny, ajustarPrecos, comandoFixar, pedirVendas, itemDaLinha, listaFamilia, nicksFamilia, ehFamilia, nomeFamilia, anotarFamilia, marcarCompraFamilia, textoFamilia, recebeuMinhasCompras, livroVenda, recebeuMinhasVendas, custoFifoItem, consertarVendasItem2136, acharHunt, acharLutador, trocarCaca, trocarLutadorEHunt, comandoHunt, comandoAtivo |
| 5720 a 5735 | lances | acertarRelogio, agoraServidor, gastoPvp |
| 5736 a 5888 | 2.11.0: filtros de revenda e ponte com as contas extras | giroSemana, motivoGiro, filtroRevenda, classeExtras, tgApi, quadroEscrever, quadroGitHub, quadroPublicar, sinalSoExtras, sinalExtras |
| 5889 a 6597 | 2.11.41 (pedido dela em 20/11: "pode fazer com que todos os comandos da principal também valham para as secundárias") | extrasDados, salvarPlanosExtras, apelidoExtra, nickExtra, logComandoExtra, publicarComando, fichaExtra, pokemonsDaExtra, acharNaExtra, anuncioDaExtra, extraDoPokemon, compraDaExtra, custoExtra, rotaExtra, comandoExtra, textoColecaoExtra, novoPlanoExtra, naoVendeuA, anunciarNaExtra, pidDaExtra, mudarNaExtra, cancelarNaExtra, precoNaExtra, fixarNaExtra, lerDadosDaExtra, mandarCustosExtra, refItemMoeda, arredCoins, shinyDaExtra, anunciosLidos, vagasDaExtra, esperaCriarMs, planoVivo, planoVenceu, comprasParadas, quemSobeNaVaga, cuidarAnunciosExtras, v3OlharPedidoRelatorio, extrasTirados, marcarTiradoDaExtra, v3AnunciarComprasExtras, avaliarPlanoExtra, textoExtrasRelatorio, testarExtras, vigiaLinks, vigiaSinal, vigiaTexto, versaoRodando, versaoMaior, versaoConferir, versaoTexto, versaoEntrou, socorroDaAba, vigiaExtras, cautelaDe, cautelaTexto, comandoCautela, cautelaBarra, agendarLance, verificarLances, gastoGemas24h, emJogoGemas, lancePago, registrarPago, acharLance |
| 6598 a 6644 | 2.12.4 (V3): reserva do PvP | v3GanhoTroca, v3Reservar, v3NaReserva, v3TaxaVitoria, v3Trabalho, v3TextoReservas, v3RevisarReservas |
| 6645 a 6692 | 2.12.0 (V3, peça 1): Mercado próprio, varredura de reforço do PvP e comando "mercado" | v3Cfg, v3Set, v3Filtro, v3FeedTick, v3Patrimonio, v3Lista |
| 6693 a 6697 | 2.12.11 (V3): rotina da madrugada | v3NoiteLog, v3Hash |
| 6698 a 6804 | 2.12.75 (25/11, pedido dela: "pode fazer os comandos que você quiser para checar a qualidade da IA", até US$ 40) | testeIADados, testeIASubir, testeIAProximo, testeIADossie, testeIAComecar |
| 6805 a 7238 | 2.12.81 (25/11): trilha de shiny caro, em SIMULAÇÃO | simFaixaTeto, shinyForte, simDegrau, giroCfg, shinyGiro, shinyLentoAberto, giroNum, giroTexto, comandoGiro, simChance, simPct, simRedondo, simNuvem, simMaiorExtra, simAuto24, simGastoMes, baixarApoioShiny, preverShiny, dossieAoVivo, simLista, shinyPrecos, shinyPrecoAnotar, shinyPrecosTexto, simShinyOlhar, simProximo, simTexto, comandoSimulacao, censoComecar, censoPagina, censoEvento, censoFim, v3NoiteComecar, v3NoiteFase, v3NoiteWiki, v3NoitePagina, v3NoitePerfil, v3NoiteEvento |
| 7239 a 7347 | 10/12 08h58, pedido dela: o site dos guias (pokeidleguide.io) lido todo dia de madrugada, sozinho | guiasPegar, guiaMarca, guiasMudancas, guiaArquivo, guiasMensagem, guiasLer, espelhoLigacoes, espelhoLer, guiasHoraDeLer |
| 7348 a 7404 | 2.12.17 (V3): dados do painel da central das lives | v3Painel, v3PainelContarMeus, v3PainelSubir |
| 7405 a 7627 | 2.12.23 (V3): conselheiro do dia | v3Linha, v3ShinyMed, v3PreyMelhor, v3IdsHunt, v3PreyExtra, v3Kph, v3ViradaMs, v3ConselhoTexto, v3ComandoLote, v3Lote, v3ComandoMercado, v3Descer, v3Comando, analisarMercado |
| 7628 a 7663 | 2.11.53: Torneios da Comunidade (streamers abrem torneios; em 20/11 o Dersin abriu dois) | idDoDetalhe, guardarTorneio, textoTorneios |
| 7664 a 7778 | gravação de pedidos ao jogo (para o Claude aprender formatos novos) | mascarar, anuncioCitado, formaDe, rotina, saida, entrada |
| 7779 a 7934 | 2.14.0 (26/11, pedido dela: "você não consegue fazer os testes só? em grande quantidade"): laboratório de Treinamento | labBaixar, labProxima, labTick, labResultado, labTexto, leilaoPedir, leilaoGuardar, recebeuLeilao, recebeuLeilaoLote, leilaoTick, leilaoNome, leilaoAberto, comandoLeilao, leilaoRelatorio, receber, receberSaida, provavelCompra |
| 7935 a 8222 | 2.11.28: Passe, boosts e Outland (pedido dela em 18/11) | diaBR, inicioDiaBR, ativo, chaveBoost, horaMin, lerEstadoPasse, lerPasseTexto, diagAuto, lerWelcomeInteiro, passeResgatado, twitchJunto, proximoDoPasse, diaDeCaptura, autoCompleto, cuidarDoPasse, trocarBolas, v3BolaLigar, v3BolaVigia, cuidarDaBeast, pedirLivesObj, lembreteVespera, lembrarSuprimentos, lembrarBeast, ehOutland, melhorTierOutland, cuidarDaOutland |
| 8223 a 8268 | reposição automática no NPC | compraNaLoja, repor |
| 8269 a 8439 | situação da conta: contadores de farm e relatório (menu "Mandar relatório da conta") | novoFarm, anotarPkMud, porCimaDoRetrato, lerEstadoConta, anotarCaptura, contarBatalha, lerCampo, lerPvp, recebeuMeus, relatorioConta, pedirRelatorio, relatorioTexto, avisoEstoque |
| 8440 a 8526 | 2.11.44: Prey (atualização de 20/11) | chaveDiaPrey, preyCartela, preyBonusDe, preyBonusTexto, preyResumo, preyLog, preyLer, preyEscolher, preyDaConta, preyCuidar |
| 8527 a 9026 | 2.11.43: conselheiro de hunt (pedido dela em 20/11, com teste automático sem perguntar) | salvarCons, logCons, diaEvento, diaAgora, fimDoDiaCons, diaChaveData, escudoAgora, fatorEstagio, valorShiny, espDaHunt, valorHunt, efetivo, effHunt, medCons, chaveCons, conselheiroEv, medir, bolaRef, chanceDe, pctBr, vezesBr, nomeOp, trocarPara, noLugar, outraCoisaMexe, voltarBase, pararPorMao, avaliarTeste, candidatasCons, jaTestado, cicloConselheiro, cuidarConselheiro, textoConselheiro, comandoConselheiro, checarHuntsNovas, olharSaldo, checar, ligar |

## pokeidle-lives.user.js (versão 1.49, 2332 linhas, 14 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 33 | cabeçalho e começo do script | escondidaReal, visivelReal |
| 34 a 57 | CONFIGURAÇÃO |  |
| 58 a 470 | FUNÇÕES PURAS (testadas fora do navegador) | tiposDePremios, pacotesDoCanal, maxHoras, horasResgataveis, melhorPacote, pacotesDePremios, versaoMaior, urlCanal, urlCurta, recomendar, textoRecomendacao, precisaSequencia, escolherCanal, extrairCanais, lerListaColada, lerNumeroTela, avaliarContagem, ajustarAbas, posicaoJanela, planoResgate, horaCurta, milhar, textoPlano, lerComandoResgate, lerOrdemTexto, combinarPacotes, lerEstadoJogo, ordenarCanaisDoResgate, fimPelasDuasLeituras, leiturasTxt, entregasDoResgate, resumoEntregas, botaoQueAbreOChat |
| 471 a 627 | NAVEGADOR | agora, gravarKick, ler, gravar, $, dorme, logar, hora, cookie, cfg, canais, naoSegue, idFixo, centralViva, atualizarCustos, souLider, abasDe |
| 628 a 768 | leitura das plataformas | gqlTwitch, lerTwitch, kickJson, lerKickVivo, lerKickSaldo, lerSegueTwitch, lerPremiosTwitch, listaDePremiosKick, lerPremiosKick, premiosDaTela, fimDoBonus, anotarFins, autoXpEstadoGlobal |
| 769 a 925 | ORDENS DE RESGATE (1.21) | textoOrdem, criarOrdem, textoOrdens, descreverPacotes, guardarOpcoes, lerSegueKick, guardarSaldo, logarVarredura, atualizarPlataforma |
| 926 a 1380 | ABA DE LIVE (Twitch ou Kick) | plataformaDaPagina, canalDaUrl, idDaAba, iniciarAba, fechar, navegar, clicarPortao, clicarBau, videoTocando, saldoDaTela, lerMeuSaldo, ciclo, aparecer, vis, txt, rotulo, temNumero, menuAberto, testarResgate |
| 1381 a 1521 | PÁGINA DO JOGO | iniciarJogo, capturar, cicloJogo, recebeuPonte, aplicarJogo, pedirJogo, responder |
| 1522 a 2055 | CENTRAL (aba sem vídeo, numa janela só das lives) | iniciarCentral, montarPainel, lerPainelGh, desenharDash, mostrar, ciclo, abrirAbas, reiniciarAba, custoNoCanal, abasAbertas, canaisQuePagam, executarResgate, vivoAgora, conferirResgates, conferirEntregas, reverBloqueios, resgatarAgora, autoXp, mudarOrdem, executarOrdens, conferirVersao, recarregarAbasAntigas |
| 2056 a 2186 | RELATÓRIO | montarRelatorio, relatorio |
| 2187 a 2238 | LIGAR, DESLIGAR, PLANO | ligar, mudarAbas, desligar, textoPlanoAgora |
| 2239 a 2295 | GITHUB (1.16) | ghChave, ghB64, ghUrl, ghSha, ghSubir, ghRelatorio, ghMenuChave |
| 2296 a 2315 | MENU DO TAMPERMONKEY |  |
| 2316 a 2332 | QUEM SOU EU |  |

## pokeidle-extra.user.js (versão 1.78, 1371 linhas, 17 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 18 | cabeçalho e começo do script |  |
| 19 a 71 | REGRAS (tudo que dá para ajustar está aqui) |  |
| 72 a 89 | memória (fica no navegador deste perfil) | salvar, agora, hora, fmt, registrar |
| 90 a 151 | estado da conta, montado com o que o servidor manda | doDia, outlandAlvo, somLigar, somEstado, somaItens, huntDe, nomeHunt, taxaXp, conta |
| 152 a 368 | 1.5: avisos de captura | avisar, fichaTxt, textoCaptura, capturaAvaliada, vencidosParados, capturasSemResposta, conferirColecao, fundirEstado, mudouLugar, meusAnuncios, receber, receber2, aprender, mandar, religarBola |
| 369 a 420 | 1) repor poção e revive | contaArremessa, repor |
| 421 a 495 | 2) parada no Centro: cura e volta | religar, diaNovo, fugirDoDia, quedaXp |
| 496 a 613 | 3) escada de hunts | degraus, brecha, trocarPara, passoTroca, passoTroca2, escada |
| 614 a 819 | 4) 1.6: sorteios do Mercado a pedido da principal | ehPrincipal, inteiro, reservaSorteio, estoqueParado, receberSinal, passoSorteio, anotarResposta, eventoMercado, sortTxt, paradoNaConta, outroEsperaVaga, anunciarNaHora, pendDe, comprasSemAnuncio, shinyDoSinal, precoShinyComprado, botaoAnunciarShiny, textoGanhou, amostrar |
| 820 a 1052 | 5) 1.20: comandos da principal (os mesmos do Telegram da principal, com o nome desta conta na frente) | pidDe, semAcentoX, taxaPk, liquidoPk, nomeCompra, descAn, moedaTxt, guardarMeus, pedirMeus, sumiu, vendidoNaHora, conferirSumidos, vendasDaConta, respostaJogo, textoJogo, subirRelatorio, statusTexto, executarComando, cmdHunt, cmdAnunciar, cmdMudar, cmdCancelar, subirEstado, dadosParaPrincipal |
| 1053 a 1075 | 1.15: vigia da própria conta | vigiar |
| 1076 a 1102 | relógio | cuidarDoPasse, tique |
| 1103 a 1130 | 1.23: custo ou captura nas mensagens de anúncio (pedido dela em 20/11) | minhaCapturaExtra, ligarCustos, origemExtra |
| 1131 a 1191 | 1.22: Depot ao NPC e mensagens de negociação | lixoExtra, venderDepotExtra, nomeDoAnuncioCom, avisarComercio, comercioEvento |
| 1192 a 1246 | 1.21: Prey (atualização de 20/11) | diaPrey, preyC0, preyBonusTxt, preyDoEstado, preyEvento, preyEscolher, preyCuidar |
| 1247 a 1351 | etiqueta na tela (clique abre o registro) | situacao, dh, ativoTxt, nomeRelatorio, relatorio, baixarRelatorio, pintar |
| 1352 a 1371 | ligação com a conexão do jogo (mesma técnica da ponte) | escutar |

## pokeidle-extra-ponte.user.js (versão 1.19, 341 linhas, 1 seções)

| Linhas | Seção | Funções declaradas |
|---|---|---|
| 1 a 341 | cabeçalho e começo do script | guardado, horaCurta, mandar, reenviarPendentes, mandarArquivo, ghChave, ghB64, ghUrl, ghShaDe, estadoSubir, ghSubir, ghMenuChave, relatorioChegou, paraPagina, situacao, lerQuadroTexto, entregar, minutos, leituraBoa, semLeitura, lerArquivo, lerFixada, lerQuadro, versaoMaior, versaoConferir, socorroDaAba |
