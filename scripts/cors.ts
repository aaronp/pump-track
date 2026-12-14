/** Headers that let a nano host on another origin (https://aaronp.github.io) fetch from this machine. Chrome asks a
 *  public site's request to localhost to be allowed explicitly (Private Network Access), hence the last header. */
export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Private-Network': 'true',
}
