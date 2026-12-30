Il s'agit de mon premier jeu fait avec Unreal Engine. C'est un jeu PvE à la troisième personne où l'on peut casser des objets et tuer des créatures. Le but était surtout de comprendre comment fonctionne Unreal, ce n'est donc pas un jeu complet et peaufiné.

- [Télécharger la version 1.0.0 (releases GitHub)](https://github.com/Nyuu-s/ULearning1/releases/tag/1.0.0)

J'ai fait un simple menu pour lancer le jeu. Le but est de tuer le loup dans le donjon. On peut récupérer plusieurs objets : des épées, de l'or, des âmes et des cœurs, qui agissent sur la vie. Pour l'instant, l'or et les âmes ne servent qu'au score.

![](ulearning1/start-game.mp4)

Chaque couleur de cœur a un effet différent, réglable dans l'éditeur : deux cœurs de la même couleur peuvent donc avoir des valeurs différentes. Les rouges redonnent de la vie (20 ou plus). Les verts augmentent la vie maximum. Les jaunes augmentent la vie actuelle et la vie maximum. Enfin, les violets remplacent la vie du joueur par une certaine valeur, qui peut être 1 ou 1000 selon la chance :)

![](ulearning1/weapon-combat.mp4)

J'ai utilisé des blend spaces d'animation et du motion warping pour les attaques des ennemis, il faut donc esquiver au bon moment. Il y a 3 types d'ennemis : les paladins, les insectes et le loup.

![](ulearning1/enemy-type-2.mp4)

![](ulearning1/boss-fight.mp4)

J'ai aussi pu expérimenter la cinématique inverse des pieds, en utilisant un sphere trace.

![](ulearning1/feet-ik.mp4)
