
class Character {
    constructor(x, y, width, height, joystick, bullets, shootBullet) {
        this.sprite = new Image();
        this.sprite_damaged = new Image();
        this.sprite_damaged.src = '/images/character_damaged.png';
        this.sprite.onload = () => {
            this.spriteLoaded = true; // Set flag to true once image is loaded
            // You can also call a method to render your character here if needed
        };
        this.sprite.src = '/images/character.png';
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.joystick = joystick;
        this.speed = 2;
        this.bullets = bullets;
        this.shootBullet = shootBullet;
        this.bulletDamage = 10;
        this.bulletSpeed = 300;
        this.bulletExplodeSize = 20;
        this.lastShotTime = 0;
        this.shootInterval = 0.3; // Minimum time between shots in seconds
        this.lastDamageTime = 0;
        this.maxHealth = 100;
        this.health = this.maxHealth;
        this.numFiringDirections = 1; // Number of directions to fire bullets
        this.firingIdx = 0; // Current firing direction
        this.damageCooldown = 0.25; // Minimum time between taking damage in seconds
        this.time = 0
        this.lastFrameChangeTime = 0;
        this.spriteReverse = false;
    }

    // Update the character's position or other properties
    update(dt, ctx) {
        this.time += dt;

        this.x += this.joystick.currVals.x * dt * this.speed;
        this.y += this.joystick.currVals.y * dt * this.speed;

        if (this.time - this.lastFrameChangeTime > 0.1 && this.joystick.isActive){
            this.lastFrameChangeTime = this.time;
            this.spriteReverse = !this.spriteReverse;
        }
        if (this.x < 0) this.x = 0;
        if (this.x > ctx.canvas.width - this.width) this.x = ctx.canvas.width - this.width;
        if (this.y < 0) this.y = 0;
        const bottom_buffer = 50; // px
        if (this.y > ctx.canvas.height - this.height - bottom_buffer) this.y = ctx.canvas.height - this.height - bottom_buffer;
        // Shooting
        if (this.joystick.isActive) {
            if (this.time - this.lastShotTime > this.shootInterval) {
                this.lastShotTime = this.time;
                let angle = Math.atan2(this.joystick.currVals.y, this.joystick.currVals.x);
                this.firingIdx = (this.firingIdx + 1) % this.numFiringDirections;
                this.shootBullet(this.x + this.width/2, this.y + this.height/2, angle + (2 * Math.PI / this.numFiringDirections) * this.firingIdx, this.bulletDamage, this.bulletSpeed,this.bulletExplodeSize);
            }
        }
    
    }

    damage(amount) {
        if (this.health <= 0) return;
        if (this.time - this.lastDamageTime > this.damageCooldown) {
            this.lastDamageTime = this.time;
            this.health -= amount;
            if (this.health <= 0) {
                this.health = 0;
                console.log('Game over!');
            }
        }
    }


    // Draw the character on the canvas
    draw(ctx) {
        if (this.time - this.lastDamageTime < this.damageCooldown) {
            ctx.drawImage(this.sprite_damaged, this.x, this.y, this.width, this.height);
        } else {
            if (this.spriteLoaded) { // Check if the sprite has loaded before drawing
                if (this.spriteReverse) {
                    ctx.save();
                    ctx.translate(this.x + this.width, this.y);
                    ctx.scale(-1, 1);
                    ctx.drawImage(this.sprite, 0, 0, this.width, this.height);
                    ctx.restore();
                } else {
                    ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
                }
            } else {
                console.log('Image not yet loaded');
            }
        }


        // Draw health bar
        if (this.health / this.maxHealth < 0.3) {
            ctx.fillStyle = 'red';
        } else if (this.health / this.maxHealth < 0.6) {
            ctx.fillStyle = 'yellow';
        } else {
            ctx.fillStyle = 'green';
        }
        ctx.fillRect(this.x, this.y - 10, this.width * (this.health / this.maxHealth), 5);
    }
}

class Tower {
    constructor(x, y, shootBullet) {
        this.x = x;
        this.y = y;
        this.radius = 20;
        this.shootBullet = shootBullet;
        this.sprite = new Image();
        this.sprite.src = '/images/tower.png';
        this.angle = 0;
        this.lastShotTime = 0;
        this.shootInterval = 0.5; // Minimum time between shots in seconds
        this.time = 0;
    }

    update(dt, ctx) {
        this.time += dt;
        if (this.time - this.lastShotTime > this.shootInterval) {
            this.lastShotTime = this.time;
            this.angle += Math.PI / 8;
            this.shootBullet(this.x, this.y, this.angle, 10, 300, 20);
        }
    }

    draw(ctx) {
        ctx.drawImage(this.sprite, this.x - this.radius, this.y - this.radius, this.radius * 2, this.radius * 2);
    }
}

class Bullet {
    constructor(x, y, angle, canvas, enemies, damage, speed = 300, explodeSize) {
        this.x = x;
        this.y = y;
        this.speed = speed;
        this.angle = angle;
        this.width = 2;
        this.height = 2;
        this.isActive = true; // Indicates whether the bullet is active
        this.exploding = false; // Indicates whether the bullet is exploding
        this.canvas = canvas;
        this.enemies = enemies;
        this.damage = damage;
        this.explodeSize = explodeSize;
        this.time = 0;

    }

    update(dt) {
        // Update position based on speed and angle
        this.time += dt;
        this.x += Math.cos(this.angle) * this.speed * dt;
        this.y += Math.sin(this.angle) * this.speed * dt;

        if (this.exploding) {
            this.isActive = false;
            return;
        }

        // Optional: Deactivate bullet if it goes off screen
        if (this.x < 0 || this.x > this.canvas.width || this.y < 0 || this.y > this.canvas.height) {
            this.isActive = false;
        }

        // check if it hits an enemy
        this.enemies.forEach(enemy => {
            if (this.x < enemy.x + enemy.width &&
                this.x + this.width > enemy.x &&
                this.y < enemy.y + enemy.height &&
                this.y + this.height > enemy.y) {
                this.isActive = this.exploding = true;
            }
        });
        if (this.exploding) {
            this.enemies.forEach(enemy => {
                // circular explosion
                if (Math.sqrt((this.x - enemy.x) ** 2 + (this.y - enemy.y) ** 2) < this.explodeSize + enemy.width / 2) {
                    enemy.damage(this.damage, this);
                }
            });
        }
    }

    draw(ctx) {
        if (this.exploding) {
            ctx.fillStyle = 'orange'; // Color of the explosion
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.explodeSize, 0, 2 * Math.PI);
            ctx.fill();
            return;
        }
        ctx.fillStyle = 'white'; // Color of the bullet
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

class Powerup {
    constructor(string, callback) {
        this.string = string;
        this.callback = callback;
    }

    use(player) {
        this.callback(player);
    }
}


class Enemy {
    constructor(x, y, player, canvas) {
        this.player = player;
        this.canvas = canvas;
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.speed = 40; // Speed in pixels per second
        this.color = 'red';
        this.dead = false;
        this.time = 0;
        this.attack_damage = 5;
        this.health = 1;
        this.sprite = new Image();
        this.spriteLoaded = false; // Flag to check if the sprite has loaded
        this.sprite.src = '/images/goon.png';
        this.sprite.onload = () => {
            this.spriteLoaded = true; // Set flag to true once image is loaded
            // You can also call a method to render your character here if needed
        };
    }

    checkCollision() {
        // check if it hits the player
        if (this.x < this.player.x + this.player.width &&
            this.x + this.width > this.player.x &&
            this.y < this.player.y + this.player.height &&
            this.y + this.height > this.player.y) {
            this.player.damage(this.attack_damage);
        }
    }

    move(dt) {
        const dx = this.player.x - this.x;
        const dy = this.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            const vx = (dx / distance) * this.speed; // Velocity in X direction
            const vy = (dy / distance) * this.speed; // Velocity in Y direction

            // Update position based on velocity and the delta time
            this.x += vx * dt;
            this.y += vy * dt;
        }
    }

    update(dt) {
        this.time += dt;
        // Calculate direction towards the player
        this.move(dt);
        this.checkCollision();

    }

    damage(amount, bullet) {
        this.health -= amount;
        if (this.health <= 0) {
            this.dead = true;
        }
    }


    draw(ctx) {
        if (this.spriteLoaded) { // Check if the sprite has loaded before drawing
            ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
        }
    }
}

class basicBoss extends Enemy {
    constructor(x, y, player, canvas) {
        super(x, y, player, canvas);
        this.width = 30;
        this.height = 30;
        this.health = 30;
        this.sprite.src = '/images/boss.png';
    }
};

class BigRobotBoss extends Enemy {
    constructor(x, y, player, canvas) {
        super(x, y, player, canvas);
        this.width = 50;
        this.height = 50;
        this.health = 100;
        this.sprite.src = '/images/big_robot.png';
    }

    damage(amount, bullet) {
        super.damage(amount, bullet);
        // bump the boss away from the bullet 10 pixels using bullet.angle
        var bump_x = Math.cos(bullet.angle) * 20;
        var bump_y = Math.sin(bullet.angle) * 20;
        this.x += bump_x;
        this.y += bump_y;
    }
    
};

class manhattanEnemy extends Enemy {
    constructor(x, y, player, canvas) {
        super(x, y, player, canvas);
        this.color = 'blue';
        this.move_direction = "south";
        this.sprite.src = '/images/manhattan.png';
    }

    move(dt) {

        // Check if outside the canvas
        if (this.x < 0) {
            this.move_direction = "east";
        }
        if (this.x > this.canvas.width - this.width) {
            this.move_direction = "west";
        }
        if (this.y < 0) {
            this.move_direction = "south";
        }
        if (this.y > this.canvas.height - this.height) {
            this.move_direction = "north";
        }

        // check if aligned with player in x or y direction
        if (this.x < this.player.x + this.player.width &&
            this.x + this.width > this.player.x) {
            if (this.y < this.player.y) {
                this.move_direction = "south";
            } else {
                this.move_direction = "north";
            }
        }
        if (this.y < this.player.y + this.player.height &&
            this.y + this.height > this.player.y) {
            if (this.x < this.player.x) {
                this.move_direction = "east";
            } else {
                this.move_direction = "west";
            }
        }

        // move in the direction
        if (this.move_direction == "north") {
            this.y -= this.speed * dt;
        }
        if (this.move_direction == "south") {
            this.y += this.speed * dt;
        }
        if (this.move_direction == "east") {
            this.x += this.speed * dt;
        }
        if (this.move_direction == "west") {
            this.x -= this.speed * dt;
        }

    }

    draw(ctx) {
        if (this.spriteLoaded) { // Check if the sprite has loaded before drawing
            if (this.move_direction == "south") {
                ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
            } else if (this.move_direction == "north") {
                ctx.save();
                ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
                ctx.rotate(Math.PI);
                ctx.drawImage(this.sprite, -this.width / 2, -this.height / 2, this.width, this.height);
                ctx.restore();
            }
            else if (this.move_direction == "east") {
                ctx.save();
                ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
                ctx.rotate(-Math.PI / 2); // Corrected the rotation for "west"
                ctx.drawImage(this.sprite, -this.width / 2, -this.height / 2, this.width, this.height);
                ctx.restore();
            }
            else if (this.move_direction == "west") {
                ctx.save();
                ctx.translate(this.x + this.width/ 2, this.y + this.height / 2);
                ctx.rotate(Math.PI / 2); // Corrected the rotation for "east"
                ctx.drawImage(this.sprite, -this.width / 2, -this.height / 2, this.width, this.height);
                ctx.restore();
            }
            

        }
    }
};



class VirtualJoystick {
    constructor(canvas) {
        this.canvas = canvas;
        this.isActive = false;
        this.startPos = { x: 0, y: 0 };
        this.currVals = { x: 0, y: 0 };
        this.maxRadius = 50;
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this), false);
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this), false);
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this), false);
        this.canvas.addEventListener('touchcancel', this.handleTouchEnd.bind(this), false);
    }

    draw(ctx) {
        if (this.isActive) {
            ctx.beginPath();
            ctx.arc(this.startPos.x, this.startPos.y, this.maxRadius, 0, 2 * Math.PI, false);
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'red';
            ctx.stroke();

            // Draw a line from the center of the joystick to the current touch position
            ctx.beginPath();
            ctx.moveTo(this.startPos.x, this.startPos.y);
            ctx.lineTo(this.startPos.x + this.currVals.x, this.startPos.y + this.currVals.y);
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'red';
            ctx.stroke();
        }
    }

    handleTouchStart(event) {
        event.preventDefault();
        if (event.touches.length > 0) {
            let touch = event.touches[0];
            this.startPos.x = touch.clientX;
            this.startPos.y = touch.clientY;
            this.isActive = true;
        }
    }

    handleTouchMove(event) {
        if (!this.isActive) return;

        if (event.touches.length > 0) {
            let touch = event.touches[0];
            let dx = touch.clientX - this.startPos.x;
            let dy = touch.clientY - this.startPos.y;

            let distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > this.maxRadius) {
                let factor = this.maxRadius / distance;
                dx *= factor;
                dy *= factor;
            }

            this.currVals.x = dx;
            this.currVals.y = dy;
        }
    }

    handleTouchEnd(event) {
        this.isActive = false;
        this.currVals.x = 0;
        this.currVals.y = 0;
    }
};


window.addEventListener('load', function () {
    var canvas = document.getElementById('gameCanvas');
    var ctx = canvas.getContext('2d');
    var lastTime = 0; // For delta time calculation

        // Function to get a spawn location just beyond the canvas edges
    function getSpawnLocation() {
        const side = Math.floor(Math.random() * 4); // Choose a random side
        const offset = 15; // Offset beyond the edge
        let x, y;

        switch(side) {
            case 0: // Top
                x = Math.random() * canvas.width;
                y = -offset;
                break;
            case 1: // Right
                x = canvas.width + offset;
                y = Math.random() * canvas.height;
                break;
            case 2: // Bottom
                x = Math.random() * canvas.width;
                y = canvas.height + offset;
                break;
            case 3: // Left
                x = -offset;
                y = Math.random() * canvas.height;
                break;
        }

        return { x, y };
    }

    var bullets = [];
    var enemies = [];
    var towers = [];

    var towerFiringRate = 0.5; // Seconds between tower shots

    var powerups = [
        new Powerup('Heal', function(player) {
            player.health = Math.min(player.maxHealth, player.health + 30);
        }),
        new Powerup('Speed Increase', function(player) {
            player.speed = player.speed * 1.2;
        }),
        new Powerup('Faster shooting', function(player) {
            player.shootInterval = player.shootInterval * 0.8;
        }),
        new Powerup('More directions', function(player) {
            player.numFiringDirections++;
        }),
        new Powerup('More damage', function(player) {
            player.bulletDamage *= 1.5;
        }),
        new Powerup('Faster bullets', function(player) {
            player.bulletSpeed *= 1.3;
        }),
        new Powerup('Bigger explosion', function(player) {
            player.bulletExplodeSize += 10;
        }),
        new Powerup('Create Tower', function(player) {
            let tower = new Tower(player.x, player.y, shootBullet);
            tower.shootInterval = towerFiringRate;
            towers.push(tower);
        }),
        new Powerup("Faster Tower Shooting", function(player) {
            towerFiringRate *= 0.8;
            towers.forEach(tower => {
                tower.shootInterval = towerFiringRate;
            });
        }),
    ];

    // Function to shoot a bullet
    function shootBullet(x, y, angle, damage, speed, explodeSize) {
        let bullet = new Bullet(x, y, angle, canvas, enemies, damage, speed, explodeSize);
        bullets.push(bullet);
    }

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }


    var joystick = new VirtualJoystick(canvas);
    var mainCharacter = new Character(canvas.width / 2, canvas.height / 2, 20, 20, joystick, bullets, shootBullet); // Starting at the middle-left of the screen
    var tower = new Tower(canvas.width / 2, canvas.height / 2 + 60, shootBullet);
    towers.push(tower);

    // Function to create and add an enemy to the list
    function spawnEnemy() {
        let spawnLocation = getSpawnLocation();
        if (Math.random() > 0.9) {
            let enemy = new basicBoss(spawnLocation.x, spawnLocation.y, mainCharacter, canvas);
            enemies.push(enemy);
        } else if (Math.random() > 0.5) {
            let enemy = new Enemy(spawnLocation.x, spawnLocation.y, mainCharacter, canvas);
            enemies.push(enemy);
        } else {
            let enemy = new manhattanEnemy(spawnLocation.x, spawnLocation.y, mainCharacter, canvas);
            enemies.push(enemy);
        }
    }
    let spawnLocation = getSpawnLocation();
    let big_robot_boss = new BigRobotBoss(spawnLocation.x, spawnLocation.y, mainCharacter, canvas);
    enemies.push(big_robot_boss);

    var lastEnemySpawnTime = 0;
    var enemySpawnInterval = 2; // Spawn a new enemy every 1 second

    var killCount = 0;
    var nextPowerup = 5;
    var powerupSet = [];
    var gameTime = 0;
    var lastSpawnIncreaseTime = 0;

    // The main update loop
    function update(time) {
        var timeSec = time / 1000.0; // Convert time to seconds
        requestAnimationFrame(update); // Request the next frame
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#987a6f"
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        var dt = (time - lastTime) / 1000.0; // Time since last frame in seconds
        lastTime = time;

        // Draw the score
        ctx.fillStyle = "white";
        ctx.font = "20px Arial";
        ctx.fillText("Kills: " + killCount, 20, 30);

        if (mainCharacter.health <= 0) {
            // print game over
            ctx.fillStyle = "yellow";
            ctx.font = "30px Arial";
            ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2);
            return;
        }

        mainCharacter.draw(ctx);
        for (let i = 0; i < bullets.length; i++) {
            bullets[i].draw(ctx);
        }
        for (let i = 0; i < enemies.length; i++) {
            enemies[i].draw(ctx);
        }
        for (let i = 0; i < towers.length; i++) {
            towers[i].draw(ctx);
        }

        if (killCount >= nextPowerup) {
            if (powerupSet.length == 0) {
                // choose 3 random powerups
                while (powerupSet.length < 3) {
                    let idx = Math.floor(Math.random() * powerups.length);
                    if (!powerupSet.includes(powerups[idx])) {
                        powerupSet.push(powerups[idx]);
                    }
                }
                function handleTouchStart(event) {
                    const rect = canvas.getBoundingClientRect();
                    const x = event.touches[0].clientX - rect.left; // Adust X based on canvas position
                    const y = event.touches[0].clientY - rect.top;  // Adjust Y based on canvas position
                
                    // Assuming each text's height to be about 24px, including some padding
                    const tapTargetHeight = 24;
                    // Assuming a generous width for the tap target based on the text length
                    const tapTargetWidth = 100; // You might need to adjust this based on your actual text length
                
                    for (let i = 0; i < powerupSet.length; i++) {
                        // Calculate the top left corner of the tap target for each powerup
                        const tapTargetX = canvas.width / 2 - tapTargetWidth / 2;
                        const tapTargetY = 120 + 70 * i - tapTargetHeight / 2; // Adjusted to start from the top of the text
                
                        // Check if the tap is within the tap target area
                        if (x > tapTargetX && x < tapTargetX + tapTargetWidth && y > tapTargetY && y < tapTargetY + tapTargetHeight) {
                            powerupSet[i].use(mainCharacter);
                            powerupSet = [];
                            nextPowerup *= 1.5;
                            canvas.removeEventListener('touchstart', handleTouchStart); // Correctly remove the listener
                            break; // Exit the loop after using a powerup
                        }
                    }
                }
                

                // Add the event listener with the correct function reference
                canvas.addEventListener('touchstart', handleTouchStart);
            }
            // draw semi-transparent overlay
            ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Correctly position and display power-up options
            ctx.textAlign = "center"; // Center text horizontally
            ctx.fillStyle = "white";
            ctx.font = "15px Arial";
            ctx.fillText("Choose a powerup", canvas.width / 2, 50);
            ctx.fillStyle = "yellow";
            ctx.font = "20px Arial";
            for (let i = 0; i < powerupSet.length; i++) {
                ctx.fillText(powerupSet[i].string, canvas.width / 2, 120 + 70 * i);
            }
            return
        }

            
        // Game Not Paused:
        gameTime += dt;

         // Update and draw the main character
         joystick.draw(ctx);
         mainCharacter.update(dt, ctx);


        if (gameTime - lastSpawnIncreaseTime > 10) {
            lastSpawnIncreaseTime = gameTime;
            enemySpawnInterval *= 0.9; // Increase the spawn rate
        }
        console.log("spawn interval: ", enemySpawnInterval);

        // Spawn new enemies
        if (gameTime - lastEnemySpawnTime > enemySpawnInterval) {
            lastEnemySpawnTime = gameTime;
            spawnEnemy();
        }

        // Update each enemy
        enemies.forEach(enemy => {
            if (enemy.dead) {
                // Remove dead enemies
                enemies.splice(enemies.indexOf(enemy), 1);
                killCount++;
                return;
            }
            enemy.update(dt, ctx);  
        });

        // Update bullets
        bullets.forEach((bullet, index) => {
            bullet.update(dt);
            if (bullet.isActive) {
            } else {
                // Remove inactive bullets
                bullets.splice(index, 1);
            }
        });

        // Update towers
        towers.forEach(tower => {
            tower.update(dt, ctx);
        });

 

    }

    // Resize the canvas to fill browser window dynamically
    window.addEventListener('resize', resizeCanvas, false);

    // Initial call to set the canvas size correctly and start the update loop
    resizeCanvas();
    requestAnimationFrame(update);

});
