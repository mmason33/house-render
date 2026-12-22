// Everything measured about the house and yard. Units are feet.
// Origin: the house-side corner of the patio nearest the block wall.
// x runs along the back of the house (+x = downhill / tree side, -x = block wall side).
// z runs out from the house into the yard. y is up; 0 = patio level.
//
// Sources: "owner" = given by the owner. "video" = measured from a camera
// reconstruction of the walkthrough video, scaled to the patio. "sat" = traced from
// satellite view, scaled to the patio. "eye" = estimated from photos.
window.SITE = {
  lat: 38.4,
  azX: 145.8,                                        // compass bearing of +x (sat)
  patio: { x: 36, z: 30 },                           // owner
  // Existing 12 x 20 hardtop gazebo: size and centring along x from owner; its distance
  // from the yard edge of the patio read from photos (about 1.5 ft; 9 would be dead centre).
  gazebo: { x: 18, w: 20, d: 12, fromEdge: 1.5, eave: 7.3, mid: 9.4, top: 10.4 },
  house: { x0: 1.5, x1: 35.7, z1: 0, z0: -45, eave: 18.6, ridge: 25 }, // video; depth sat; ridge eye
  annex: { x0: -17, x1: 1.5, z0: -40, z1: -13, high: 13, low: 9 },     // video; depth sat; heights eye
  windows: [                                         // back wall: x0, x1, y0, y1 (video)
    [3, 11, 3.6, 7.1], [3.5, 11, 13, 17.4], [31, 34.6, 4.4, 7.1]],
  slider: [17.6, 25, 0.2, 7.1],                      // video
  wall: { face: -47, t: 3, z0: -73, z1: 79, h: 5.1 },// face and height video; ends sat
  hill: { toe: -52, crest: -77, h0: 5.5, h1: 18.5 }, // video
  // Edge of the cleared ground (sat). Trees start outside this line.
  clearing: [[50,-12],[43,14],[41,32],[31,46],[14,63],[8,79],[19,101],[4,116],[-9,126],[-19,148],
    [-42,140],[-50,129],[-84,129],[-100,122],[-92,98],[-79,74],[-79,40],[-84,23],[-92,2],[-86,-40],
    [-70,-74],[-52,-76],[-24,-84],[21,-86],[60,-74],[58,-45]],
  // Where the level pad ends on the downhill side (sat)
  edge: [[43,-12],[43,14],[41,32],[31,46],[14,63],[8,79],[17,99],[4,114],[-9,124],[-22,140]],
};
