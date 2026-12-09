/** Browser fixture only: never bypass authentication in application code. */
export async function installWorkspaceTestSession(page){
 await page.route('**/api/management/rebites/session',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({configured:true,rebitesConfigured:true,authenticated:true,email:'operator@example.invalid'})}));
}
