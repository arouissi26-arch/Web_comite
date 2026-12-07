export interface ChatProvider { reply(question:string, lang:'ca'|'es'): Promise<string> }
export class SimulatedChat implements ChatProvider {
 async reply(question:string,lang:'ca'|'es') {
  const q=question.toLowerCase();
  if(/votar|partid|polític|politic|convencer/.test(q)) return lang==='ca'?'No faig persuasió política. Puc explicar la informació publicada.':'No hago persuasión política. Puedo explicar la información publicada.';
  if(/legal|advocat|abogado|demanda|denuncia/.test(q)) return lang==='ca'?'No ofereixo assessorament legal. Consulta una persona professional.':'No ofrezco asesoramiento legal. Consulta a una persona profesional.';
  return lang==='ca'?'Mode simulat: consulta el calendari i els comunicats publicats per obtenir informació actualitzada.':'Modo simulado: consulta el calendario y los comunicados publicados para obtener información actualizada.';
 }
}
/** Contract only: credentials and calls must remain on a server, never in the browser. */
export interface RealChatAdapter extends ChatProvider {}
export interface SubscriptionService { request(email:string):Promise<'pending'|'error'> }
export class MockSubscription implements SubscriptionService { async request(_email:string){return 'pending' as const;} }
