function changeHairstyle() {
    if (desperation < 1300) {
        hairstyleOptions.push(hairstyleOptions.shift());
        setUpperTexture();
        generateMoveAnims('hair_front', hairstyleOptions[0] + '_front', true);
        generateMoveAnims('hair_back', hairstyleOptions[0] + '_back', true);
        generateMoveAnims('hair_shadow', hairstyleOptions[0] + '_shadow', true);
    }
}

function changeClothes() {
    if (desperation < 1300) {
        clothingOptions.push(clothingOptions.shift());
        setUpperTexture();
        generateMoveAnims('upper', clothingOptions[0], true);
    }
}