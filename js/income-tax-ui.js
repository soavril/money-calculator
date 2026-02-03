/**
 * 종합소득세 예상 계산기 - UI & Main Module
 *
 * 2026년 5월 신고 (2025년 귀속) 기준
 */

(function() {
    'use strict';

    const elements = {};
    let lastResult = null;

    /**
     * 초기화
     */
    function init() {
        cacheElements();
        bindEvents();
    }

    /**
     * DOM 요소 캐싱
     */
    function cacheElements() {
        elements.form = document.getElementById('income-tax-calc-form');
        elements.formSection = document.getElementById('income-tax-form');
        elements.resultSection = document.getElementById('income-tax-result');

        // 입력 필드
        elements.annualRevenue = document.getElementById('annual-revenue');
        elements.annualRevenueError = document.getElementById('annual-revenue-error');
        elements.withholdingTax = document.getElementById('withholding-tax');
        elements.withholdingManualInput = document.getElementById('withholding-manual-input');
        elements.dependents = document.getElementById('dependents');

        // 결과 표시
        elements.resultRefund = document.getElementById('income-result-refund');
        elements.resultPayment = document.getElementById('income-result-payment');
        elements.resultMixed = document.getElementById('income-result-mixed');

        elements.refundMin = document.getElementById('income-refund-min');
        elements.refundMax = document.getElementById('income-refund-max');
        elements.paymentMin = document.getElementById('income-payment-min');
        elements.paymentMax = document.getElementById('income-payment-max');
        elements.mixedRefund = document.getElementById('income-mixed-refund');
        elements.mixedPayment = document.getElementById('income-mixed-payment');

        // 요약
        elements.summaryRevenue = document.getElementById('income-summary-revenue');
        elements.summaryPrepaid = document.getElementById('income-summary-prepaid');
        elements.summaryDeduction = document.getElementById('income-summary-deduction');
        elements.summaryTaxMin = document.getElementById('income-summary-tax-min');
        elements.summaryTaxMax = document.getElementById('income-summary-tax-max');

        // 설명
        elements.rangeExplanation = document.getElementById('range-explanation-content');
        elements.expenseRateNote = document.getElementById('expense-rate-note');

        // 세금 계산 상세 (시나리오 비교)
        elements.taxDetailContent = document.getElementById('tax-detail-content');
        elements.detailRevenue = document.getElementById('detail-revenue');
        elements.detailExpenseSimple = document.getElementById('detail-expense-simple');
        elements.detailExpenseStandard = document.getElementById('detail-expense-standard');
        elements.detailIncomeSimple = document.getElementById('detail-income-simple');
        elements.detailIncomeStandard = document.getElementById('detail-income-standard');
        elements.detailDeduction = document.getElementById('detail-deduction');
        elements.detailTaxbaseSimple = document.getElementById('detail-taxbase-simple');
        elements.detailTaxbaseStandard = document.getElementById('detail-taxbase-standard');
        elements.detailTotalSimple = document.getElementById('detail-total-simple');
        elements.detailTotalStandard = document.getElementById('detail-total-standard');
        elements.detailPrepaid = document.getElementById('detail-prepaid');
        elements.detailFinalSimple = document.getElementById('detail-final-simple');
        elements.detailFinalStandard = document.getElementById('detail-final-standard');
        elements.scenarioNote = document.getElementById('scenario-note');

        // 버튼
        elements.toggleRangeExplanation = document.getElementById('toggle-range-explanation');
        elements.toggleTaxDetail = document.getElementById('toggle-tax-detail');
        elements.resetBtn = document.getElementById('income-reset-btn');
    }

    /**
     * 이벤트 바인딩
     */
    function bindEvents() {
        // 폼 제출
        elements.form.addEventListener('submit', handleSubmit);

        // 통화 입력 포맷팅
        elements.annualRevenue.addEventListener('blur', handleCurrencyBlur);
        if (elements.withholdingTax) {
            elements.withholdingTax.addEventListener('blur', handleCurrencyBlur);
        }

        // 원천징수 옵션 변경
        document.querySelectorAll('input[name="withholdingOption"]').forEach(radio => {
            radio.addEventListener('change', handleWithholdingOptionChange);
        });

        // 부양가족 +/- 버튼
        document.querySelectorAll('.number-btn').forEach(btn => {
            btn.addEventListener('click', handleNumberButton);
        });

        // 범위 설명 토글
        if (elements.toggleRangeExplanation) {
            elements.toggleRangeExplanation.addEventListener('click', toggleRangeExplanation);
        }

        // 세금 계산 상세 토글
        if (elements.toggleTaxDetail) {
            elements.toggleTaxDetail.addEventListener('click', toggleTaxDetail);
        }

        // 다시 계산
        if (elements.resetBtn) {
            elements.resetBtn.addEventListener('click', resetForm);
        }

        // 입력 시 에러 초기화
        elements.annualRevenue.addEventListener('input', () => {
            elements.annualRevenueError.textContent = '';
            elements.annualRevenue.classList.remove('error');
        });
    }

    /**
     * 폼 제출 핸들러
     */
    function handleSubmit(e) {
        e.preventDefault();

        // 폼 데이터 수집
        const formData = getFormData();

        // 유효성 검사
        if (!validateForm(formData)) {
            return;
        }

        // 계산 실행
        const result = IncomeTaxCalculator.calculate({
            incomeType: formData.incomeType,
            annualRevenue: formData.annualRevenue,
            withholdingTax: formData.withholdingTax,
            dependents: formData.dependents
        });

        lastResult = result;

        // 결과 표시
        showResult(result);
    }

    /**
     * 폼 데이터 수집
     */
    function getFormData() {
        const incomeType = document.querySelector('input[name="incomeType"]:checked').value;
        const withholdingOption = document.querySelector('input[name="withholdingOption"]:checked').value;

        return {
            incomeType,
            // 만원 단위 입력을 원 단위로 변환
            annualRevenue: Formatter.parseManWon(elements.annualRevenue.value),
            withholdingTax: withholdingOption === 'manual'
                ? Formatter.parseManWon(elements.withholdingTax.value)
                : null,
            dependents: parseInt(elements.dependents.value) || 0
        };
    }

    /**
     * 유효성 검사
     */
    function validateForm(formData) {
        let isValid = true;

        // 연간 총수입 검사 (만원 단위 입력이 원 단위로 변환된 상태)
        if (!formData.annualRevenue || formData.annualRevenue <= 0) {
            elements.annualRevenueError.textContent = '연간 총수입을 입력해주세요';
            elements.annualRevenue.classList.add('error');
            isValid = false;
        } else if (formData.annualRevenue < 1000000) {
            // 1,000,000원 = 100만원
            elements.annualRevenueError.textContent = '연간 총수입은 100만원 이상이어야 합니다';
            elements.annualRevenue.classList.add('error');
            isValid = false;
        }

        return isValid;
    }

    /**
     * 결과 표시
     */
    function showResult(result) {
        // 화면 전환
        elements.formSection.hidden = true;
        elements.resultSection.hidden = false;
        elements.resultSection.classList.add('fade-in');

        // 결과 박스 초기화
        elements.resultRefund.hidden = true;
        elements.resultPayment.hidden = true;
        elements.resultMixed.hidden = true;

        // 결과 유형에 따라 표시
        if (result.isRefund) {
            // 환급
            elements.resultRefund.hidden = false;
            elements.refundMin.textContent = formatManWon(Math.min(result.refundRange.min, result.refundRange.max));
            elements.refundMax.textContent = formatManWon(Math.max(result.refundRange.min, result.refundRange.max));
        } else if (result.isPayment) {
            // 납부
            elements.resultPayment.hidden = false;
            elements.paymentMin.textContent = formatManWon(Math.min(result.paymentRange.min, result.paymentRange.max));
            elements.paymentMax.textContent = formatManWon(Math.max(result.paymentRange.min, result.paymentRange.max));
        } else {
            // 혼합 (환급~납부)
            elements.resultMixed.hidden = false;
            const refundAmount = Math.abs(Math.min(result.range.min, result.range.max));
            const paymentAmount = Math.max(result.range.min, result.range.max);
            elements.mixedRefund.textContent = formatManWon(refundAmount);
            elements.mixedPayment.textContent = formatManWon(paymentAmount > 0 ? paymentAmount : 0);
        }

        // 계산 근거 표시
        elements.summaryRevenue.textContent = Formatter.formatCurrency(result.annualRevenue);
        elements.summaryPrepaid.textContent = Formatter.formatCurrency(result.prepaidTax);
        elements.summaryDeduction.textContent = Formatter.formatCurrency(result.deductions);

        // 최종 결과 범위 (상단 결과와 동일하게)
        const summaryFinalRange = document.getElementById('income-summary-final-range');
        if (summaryFinalRange) {
            if (result.isRefund) {
                const minRefund = formatManWon(Math.min(result.refundRange.min, result.refundRange.max));
                const maxRefund = formatManWon(Math.max(result.refundRange.min, result.refundRange.max));
                summaryFinalRange.textContent = `환급 ${minRefund}만 ~ ${maxRefund}만원`;
            } else if (result.isPayment) {
                const minPay = formatManWon(Math.min(result.paymentRange.min, result.paymentRange.max));
                const maxPay = formatManWon(Math.max(result.paymentRange.min, result.paymentRange.max));
                summaryFinalRange.textContent = `납부 ${minPay}만 ~ ${maxPay}만원`;
            } else {
                const refundAmt = formatManWon(Math.abs(Math.min(result.range.min, result.range.max)));
                const paymentAmt = formatManWon(Math.max(result.range.min, result.range.max));
                summaryFinalRange.textContent = `환급 ${refundAmt}만 ~ 납부 ${paymentAmt}만원`;
            }
        }

        // 경비율 안내
        if (result.canUseSimpleExpense) {
            elements.expenseRateNote.textContent =
                '수입이 3,600만원 미만이므로 단순경비율 적용이 가능합니다.';
        } else {
            elements.expenseRateNote.textContent =
                '수입이 3,600만원 이상이므로 기준경비율이 적용됩니다. 장부 기장 시 세금이 줄어들 수 있습니다.';
        }

        // 범위 설명 초기 숨김
        elements.rangeExplanation.hidden = true;

        // 세금 계산 상세 초기 숨김 및 데이터 채우기
        if (elements.taxDetailContent) {
            elements.taxDetailContent.hidden = true;
            populateTaxDetail(result);
        }
    }

    /**
     * 세금 계산 상세 데이터 채우기 (두 시나리오 비교)
     */
    function populateTaxDetail(result) {
        const simple = result.scenarioSimple;
        const standard = result.scenarioStandard;

        // 공통 값
        elements.detailRevenue.textContent = Formatter.formatCurrency(result.annualRevenue);
        elements.detailDeduction.textContent = Formatter.formatCurrency(result.deductions);
        elements.detailPrepaid.textContent = Formatter.formatCurrency(result.prepaidTax);

        // 단순경비율 시나리오
        elements.detailExpenseSimple.textContent = Formatter.formatCurrency(
            result.annualRevenue - simple.incomeAmount
        );
        elements.detailIncomeSimple.textContent = Formatter.formatCurrency(simple.incomeAmount);
        elements.detailTaxbaseSimple.textContent = Formatter.formatCurrency(simple.taxBase);
        elements.detailTotalSimple.textContent = Formatter.formatCurrency(simple.totalTax);

        const finalSimpleText = simple.finalTax < 0
            ? `환급 ${formatManWon(Math.abs(simple.finalTax))}만원`
            : `납부 ${formatManWon(simple.finalTax)}만원`;
        elements.detailFinalSimple.textContent = finalSimpleText;

        // 기준경비율 시나리오
        elements.detailExpenseStandard.textContent = Formatter.formatCurrency(
            result.annualRevenue - standard.incomeAmount
        );
        elements.detailIncomeStandard.textContent = Formatter.formatCurrency(standard.incomeAmount);
        elements.detailTaxbaseStandard.textContent = Formatter.formatCurrency(standard.taxBase);
        elements.detailTotalStandard.textContent = Formatter.formatCurrency(standard.totalTax);

        const finalStandardText = standard.finalTax < 0
            ? `환급 ${formatManWon(Math.abs(standard.finalTax))}만원`
            : `납부 ${formatManWon(standard.finalTax)}만원`;
        elements.detailFinalStandard.textContent = finalStandardText;

        // 시나리오 안내
        if (result.canUseSimpleExpense) {
            elements.scenarioNote.textContent =
                '수입이 3,600만원 미만이므로 단순경비율 적용이 가능합니다. 단순경비율(왼쪽) 기준으로 계산될 수 있습니다.';
        } else {
            elements.scenarioNote.textContent =
                '수입이 3,600만원 이상이므로 기준경비율이 기본 적용됩니다. 장부 작성 여부에 따라 결과가 달라질 수 있습니다.';
        }
    }

    /**
     * 만원 단위 포맷팅
     */
    function formatManWon(value) {
        const manWon = Math.round(Math.abs(value) / 10000);
        return manWon.toLocaleString('ko-KR');
    }

    /**
     * 통화 입력 blur 핸들러
     */
    function handleCurrencyBlur(e) {
        const value = e.target.value;
        const formatted = Formatter.formatCurrency(value);
        if (formatted !== '') {
            e.target.value = formatted;
        }
    }

    /**
     * 원천징수 옵션 변경 핸들러
     */
    function handleWithholdingOptionChange(e) {
        const isManual = e.target.value === 'manual';
        elements.withholdingManualInput.hidden = !isManual;
    }

    /**
     * 숫자 +/- 버튼 핸들러
     */
    function handleNumberButton(e) {
        const action = e.target.dataset.action;
        const input = elements.dependents;
        let value = parseInt(input.value) || 0;

        if (action === 'increase') {
            value = Math.min(value + 1, 10);
        } else if (action === 'decrease') {
            value = Math.max(value - 1, 0);
        }

        input.value = value;
    }

    /**
     * 범위 설명 토글
     */
    function toggleRangeExplanation() {
        const content = elements.rangeExplanation;
        content.hidden = !content.hidden;
        if (!content.hidden) {
            content.classList.add('fade-in');
        }
    }

    /**
     * 세금 계산 상세 토글
     */
    function toggleTaxDetail() {
        const content = elements.taxDetailContent;
        if (content) {
            content.hidden = !content.hidden;
            if (!content.hidden) {
                content.classList.add('fade-in');
            }
        }
    }

    /**
     * 폼 리셋
     */
    function resetForm() {
        elements.resultSection.hidden = true;
        elements.formSection.hidden = false;
        elements.formSection.classList.add('fade-in');

        elements.form.reset();
        elements.annualRevenue.value = '';
        elements.withholdingTax.value = '';
        elements.dependents.value = '0';
        elements.withholdingManualInput.hidden = true;
        elements.annualRevenueError.textContent = '';
        elements.annualRevenue.classList.remove('error');

        lastResult = null;
    }

    // DOM 로드 후 초기화
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
