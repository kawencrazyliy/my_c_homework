// 选词填空（type 24）拖拽作答
$(function () {
    var fillinBlanksContent = $('.fillBlanksChoose');
    if (fillinBlanksContent.length == 0) return;

    var fillinBlanksSource;

    fillinBlanksContent.on("dragstart", function (e) {
        fillinBlanksSource = getFillinBlanksDragSource(e.target);
    });

    fillinBlanksContent.on("dragover", function (e) {
        e.preventDefault();
    });

    fillinBlanksContent.on("dragenter", function (e) {
        var dropNode = getFillinBlanksNode(e.target);
        clearFillinBlanksStyle();
        if (dropNode && dropNode.dataset.drop === 'copy'
            && isSameFillinBlankQuestion(fillinBlanksSource, dropNode)) {
            dropNode.classList.add('drop-over');
        }
    });

    fillinBlanksContent.on("drop", function (e) {
        e.preventDefault();
        var dropNode = getFillinBlanksNode(e.target);
        clearFillinBlanksStyle();

        if (!fillinBlanksSource) {
            return;
        }

        var needRefresh = false;
        var questionId = fillinBlanksSource.dataset.qid;

        // 拖放到同一题目空位：填入（词库→空 / 空↔空）
        if (dropNode && dropNode.dataset.drop === 'copy'
            && isSameFillinBlankQuestion(fillinBlanksSource, dropNode)) {
            var sourceValue = fillinBlanksSource.childNodes[0] && fillinBlanksSource.childNodes[0].nodeValue;
            if (typeof sourceValue !== 'undefined' && sourceValue !== null) {
                sourceValue = sourceValue.replace(/[&<">']/g, function (a) {
                    return {
                        '<': '&lt;',
                        '&': '&amp;',
                        '"': '&quot;',
                        '>': '&gt;',
                        "'": '&#39;'
                    }[a];
                });
                dropNode.innerHTML = sourceValue;
                dropNode.classList.add('hasFill');
                dropNode.dataset.chooseName = fillinBlanksSource.dataset.chooseName;
                dropNode.draggable = true;
                needRefresh = true;
                questionId = dropNode.dataset.qid;
            }
        }

        // 源为空位且目标不是自身：清空原空（空↔空 互换，或拖出题干还原）
        if (fillinBlanksSource.dataset.drop == 'copy' && fillinBlanksSource !== dropNode) {
            fillinBlanksSource.innerHTML = '';
            fillinBlanksSource.classList.remove('hasFill');
            fillinBlanksSource.dataset.chooseName = "";
            fillinBlanksSource.draggable = false;
            needRefresh = true;
            if (!questionId) {
                questionId = fillinBlanksSource.dataset.qid;
            }
        }

        if (needRefresh && questionId) {
            getFillinBlanksDataForQuestion(questionId);
        }
    });

    // 初始化：对每道选词填空题更新作答数据
    $('.fillBlanksChoose').each(function () {
        var questionId = $(this).attr('data');
        if (questionId) {
            getFillinBlanksDataForQuestion(questionId);
        }
    });
});

function getFillinBlanksDataForQuestion(questionId) {
    var fillBlankList = [];
    var fillBlanks = [];
    var questionWrap = $('.fillBlanksChoose[data="' + questionId + '"]');
    if (questionWrap.length == 0) {
        questionWrap = $('#question' + questionId);
    }
    questionWrap.find('.textTarget').each(function () {
        var ele = this;
        fillBlankList.push(ele.innerText);
        var content = "";
        if (typeof (ele.dataset.chooseName) != "undefined") {
            content = ele.dataset.chooseName;
        }
        var fillBlank = {"name": fillBlanks.length + 1, "content": content};
        fillBlanks.push(fillBlank);
    });

    questionWrap.find('.blanksBox span').each(function () {
        var e = this;
        if (!e.childNodes[0] || typeof e.childNodes[0].nodeValue === 'undefined') {
            return;
        }
        var count = 0;
        fillBlankList.forEach(function (item) {
            if (item.trim() == e.childNodes[0].nodeValue.trim()) {
                count++;
            }
        });

        var dropNodeVal = e.childNodes[0].nodeValue;
        e.innerText = dropNodeVal;
        if (count > 0) {
            var iEle = document.createElement("i");
            iEle.innerText = count;
            e.appendChild(iEle);
        }
    });

    var answerStr = JSON.stringify(fillBlanks);
    $("#answer" + questionId).val(answerStr);
    if (typeof loadEditorAnswerd === 'function') {
        loadEditorAnswerd(questionId, 24);
    }
    if (typeof answerContentChange === 'function') {
        answerContentChange();
    }
}

function getFillinBlanksNode(node) {
    while (node) {
        if (node.dataset && node.dataset.drop) {
            return node;
        }
        node = node.parentNode;
    }
}

function getFillinBlanksDragSource(node) {
    while (node && node !== document) {
        if (node.dataset && node.dataset.qid != null && node.dataset.qid !== '') {
            var isBlankTarget = node.dataset.drop === 'copy';
            var isWordOption = node.parentElement && $(node.parentElement).hasClass('blanksBox');
            if (isBlankTarget || isWordOption) {
                return node;
            }
        }
        node = node.parentNode;
    }
    return null;
}

function isSameFillinBlankQuestion(source, target) {
    if (!source || !target || !source.dataset || !target.dataset) {
        return false;
    }
    var sourceQid = source.dataset.qid;
    var targetQid = target.dataset.qid;
    return sourceQid != null && targetQid != null && String(sourceQid) === String(targetQid);
}

function clearFillinBlanksStyle() {
    $('.drop-over').each(function () {
        this.classList.remove('drop-over');
    });
}

// 提交前刷新所有选词填空题的答案数据
function updateAllFillinBlanksData() {
    $('.fillBlanksChoose').each(function () {
        var questionId = $(this).attr('data');
        if (questionId) {
            getFillinBlanksDataForQuestion(questionId);
        }
    });
}
