const NAV_NODES = {
  living: { x: -3.3, z: 3.5 },
  kitchen: { x: 3.3, z: 3.5 },
  toilet: { x: 0, z: -1.75 },
  bedroom1: { x: -4.55, z: -3.5 },
  bedroom2: { x: 4.55, z: -3.5 },
  bathroom: { x: 0, z: -5.2 },
  yard: { x: 0, z: 9.0 },
  backYard: { x: 0, z: -9.0 }
};

const NAV_EDGES = [
  ['living', 'kitchen', 'living-kitchen', { x: 0, z: 3.5 }],
  ['living', 'toilet', 'toilet', { x: 0, z: 0 }],
  ['kitchen', 'toilet', 'toilet', { x: 0, z: 0 }],
  ['living', 'bedroom1', 'bedroom1', { x: -4.45, z: 0 }],
  ['kitchen', 'bedroom2', 'bedroom2', { x: 4.45, z: 0 }],
  ['toilet', 'bathroom', 'bathroom', { x: 0, z: -3.6 }],
  ['living', 'yard', 'front', { x: 0, z: 6.85 }],
  ['bathroom', 'backYard', 'back', { x: 0, z: -6.85 }]
];

export function updateCharacterNavigation(actor, target, delta, doorById) {
  const root = actor.rig.root;
  const distanceToTarget = Math.hypot(target.x - root.position.x, target.z - root.position.z);
  if (distanceToTarget <= 1.45) {
    actor.route = [];
    actor.waypointIndex = 0;
    if (actor.previewLock <= 0 && actor.rig.animation !== 'idle') actor.rig.play('idle');
    return;
  }
  actor.repathTimer -= delta;
  const destinationNode = nearestNode(target);
  if (actor.targetNode !== destinationNode || (actor.route.length === 0 && actor.repathTimer <= 0)) {
    const startNode = nearestNode(root.position);
    actor.route = buildRoute(startNode, destinationNode);
    actor.waypointIndex = 0;
    actor.targetNode = destinationNode;
    actor.repathTimer = 0.8;
    for (const waypoint of actor.route) {
      if (waypoint.doorId) doorById.get(waypoint.doorId)?.open();
    }
  }
  let waypoint = actor.route[actor.waypointIndex];
  if (waypoint) {
    const reached = moveToward(root.position, waypoint, 1.55, delta);
    if (reached) actor.waypointIndex += 1;
    if (actor.waypointIndex >= actor.route.length) actor.route = [];
  } else {
    moveToward(root.position, target, 1.55, delta);
  }
  if (actor.previewLock <= 0) actor.rig.play('walk');
}

function buildRoute(startId, targetId) {
  if (startId === targetId) return [];
  const open = new Set([startId]);
  const cameFrom = new Map();
  const cost = new Map([[startId, 0]]);
  const score = new Map([[startId, distance(NAV_NODES[startId], NAV_NODES[targetId])]]);
  while (open.size) {
    let current = null;
    for (const id of open) if (current === null || score.get(id) < score.get(current)) current = id;
    if (current === targetId) break;
    open.delete(current);
    for (const [a, b, doorId, portal] of NAV_EDGES) {
      const next = a === current ? b : b === current ? a : null;
      if (!next) continue;
      const nextCost = cost.get(current) + distance(NAV_NODES[current], NAV_NODES[next]);
      if (nextCost >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, nextCost);
      score.set(next, nextCost + distance(NAV_NODES[next], NAV_NODES[targetId]));
      cameFrom.set(next, { from: current, doorId, portal });
      open.add(next);
    }
  }
  if (!cameFrom.has(targetId)) return [];
  const edges = [];
  let current = targetId;
  while (current !== startId) {
    const step = cameFrom.get(current);
    if (!step) return [];
    edges.unshift({ portal: step.portal, doorId: step.doorId, next: current });
    current = step.from;
  }
  const route = [];
  for (const edge of edges) {
    route.push({ x: edge.portal.x, z: edge.portal.z, doorId: edge.doorId });
    route.push({ x: NAV_NODES[edge.next].x, z: NAV_NODES[edge.next].z });
  }
  return route;
}

function nearestNode(position) {
  let result = 'living';
  let best = Infinity;
  for (const [id, point] of Object.entries(NAV_NODES)) {
    const value = distance(position, point);
    if (value < best) { best = value; result = id; }
  }
  return result;
}

function moveToward(position, target, speed, delta) {
  const dx = target.x - position.x;
  const dz = target.z - position.z;
  const length = Math.hypot(dx, dz);
  if (length < 0.12) {
    position.x = target.x;
    position.z = target.z;
    return true;
  }
  const step = Math.min(length, speed * delta);
  position.x += dx / length * step;
  position.z += dz / length * step;
  return step >= length - 0.001;
}


export function turnActorToward(actor, target, delta) {
  const dx = target.x - actor.rig.root.position.x;
  const dz = target.z - actor.rig.root.position.z;
  const desiredYaw = Math.atan2(dx, dz);
  actor.rig.root.rotation.y = dampAngle(actor.rig.root.rotation.y, desiredYaw, delta, 7.5);
  actor.rig.bones.head.rotation.y = dampAngle(
    actor.rig.bones.head.rotation.y,
    clamp(angleDifference(desiredYaw, actor.rig.root.rotation.y), -0.42, 0.42),
    delta,
    8
  );
  actor.rig.bones.torso.rotation.y = dampAngle(
    actor.rig.bones.torso.rotation.y,
    clamp(angleDifference(desiredYaw, actor.rig.root.rotation.y) * 0.16, -0.12, 0.12),
    delta,
    6
  );
}


function distance(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function angleDifference(target, current) {
  let value = (target - current + Math.PI) % (Math.PI * 2);
  if (value < 0) value += Math.PI * 2;
  return value - Math.PI;
}
function dampAngle(current, target, delta, speed) {
  return current + angleDifference(target, current) * (1 - Math.exp(-delta * speed));
}
